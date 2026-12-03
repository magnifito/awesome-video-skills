/**
 * Security & integrity regression suite covering Phase 1 hardening:
 * - Vendor snapshot lockfile anchoring (catches dual file + manifest tampering)
 * - Untrusted upstream path sanitization in candidate PR Markdown
 * - Upstream rollback metadata preservation & registry consistency
 * - Symlink escape protection in safeJoin() and generation ledger
 * - Streaming SHA-256 helpers (multi-chunk)
 * - Budget overspend, asset consent/channel/territory checks, fail-closed asset audit
 * - SSRF private/loopback webhook rejection
 * - Offline mode non-destructive venv setup guard
 * - Concat/filter newline injection rejection
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { SuiteContext } from '../run-suites.js';
import { SnapshotManager } from '../../tools/upstreams/snapshot.js';
import { CandidatePrGenerator } from '../../tools/upstreams/candidate_pr.js';
import { checkRegistryConsistency } from '../../tools/upstreams/lock.js';
import { runUpstreamRollback } from '../../packages/cli/src/commands/upstream.js';
import { concatListLine, escapeFilterValue, safeJoin, sha256File, sha256FileSync } from '../../packages/media/src/proc.js';
import { findGeneration, recordGeneration, generationKey } from '../../packages/media/src/ledger.js';
import { PolicyChecker } from '../../packages/media/src/policy.js';
import { AssetAuditor } from '../../packages/media/src/asset_auditor.js';
import { NotificationDispatcher } from '../../packages/media/src/notifications.js';
import { setupSfxEnv } from '../../packages/media/src/sfx_env.js';
import { computeCanonicalRenderHash, type AssetManifest, type ProjectBrief, type RenderSettings } from '../../packages/contracts/src/index.js';
import { BrollFpsSchema } from '../../packages/contracts/src/broll.js';

export async function run(t: SuiteContext): Promise<void> {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mgv-sec-'));
  try {
    // 1. Vendor snapshot manifest pinning against approved.lock.json per-file hashes
    const snapRoot = path.join(tmp, 'snap-ws');
    const sha = 'b'.repeat(40);
    const mgr = new SnapshotManager(snapRoot);
    const origContent = 'legitimate upstream content\n';
    const origHash = crypto.createHash('sha256').update(origContent).digest('hex');
    mgr.createSnapshot('demo-src', sha, 'MIT', [{ relativePath: 'README.md', content: origContent }]);
    fs.mkdirSync(path.join(snapRoot, 'registry'), { recursive: true });
    fs.writeFileSync(
      path.join(snapRoot, 'registry', 'approved.lock.json'),
      JSON.stringify({
        lockfile_version: '1.0.0',
        generated_at: '2026-12-01T00:00:00Z',
        approved_baselines: {
          'demo-src': {
            approved_commit: sha,
            license: 'MIT',
            approved_date: '2026-12-01T00:00:00Z',
            verification_status: 'approved',
            vendored_path: `vendor/demo-src/${sha}`,
          },
        },
        file_hashes: {
          [`vendor/demo-src/${sha}/README.md`]: origHash,
        },
      }, null, 2)
    );
    t.assert(mgr.verifySnapshot('demo-src', sha).valid, 'snapshot matches lockfile per-file hash');

    // Attacker tampers with BOTH the vendored file AND snapshot.manifest.json
    const tamperedContent = 'tampered content\n';
    const tamperedHash = crypto.createHash('sha256').update(tamperedContent).digest('hex');
    const snapDir = path.join(snapRoot, 'vendor', 'demo-src', sha);
    fs.writeFileSync(path.join(snapDir, 'README.md'), tamperedContent);
    const manifestPath = path.join(snapDir, 'snapshot.manifest.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    manifest.files[0].sha256 = tamperedHash;
    manifest.files[0].bytes = Buffer.byteLength(tamperedContent);
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
    const dualTamper = mgr.verifySnapshot('demo-src', sha);
    t.assert(
      !dualTamper.valid && dualTamper.errors.some(e => e.includes('Lockfile checksum mismatch')),
      'verifySnapshot catches dual tampering of vendored file + snapshot.manifest.json',
      dualTamper.errors.join('; ')
    );

    // 2. Candidate PR path sanitization
    const pr = await CandidatePrGenerator.generatePrPayload(process.cwd(), 'hyperframes', [
      { path: 'evil` | **injected** | @admin\n<script>alert(1)</script>', changeType: 'modified' },
    ]);
    t.assert(!pr.body_markdown.includes('<script>'), 'candidate PR sanitizes HTML tags in upstream paths');
    t.assert(!pr.body_markdown.includes('@admin'), 'candidate PR neutralizes @mentions in upstream paths');
    t.assert(!pr.body_markdown.includes('evil` |'), 'candidate PR prevents Markdown table breakout');

    // 3. Upstream rollback preserves metadata & updates upstreams.json
    const rbRoot = path.join(tmp, 'rb-ws');
    fs.cpSync(path.join(process.cwd(), 'registry'), path.join(rbRoot, 'registry'), { recursive: true });
    const rbLockPath = path.join(rbRoot, 'registry', 'approved.lock.json');
    const rbLock = JSON.parse(fs.readFileSync(rbLockPath, 'utf8'));
    const prevCommit = 'c'.repeat(40);
    rbLock.approved_baselines['barty-motion-graphics'].history = [
      { commit: prevCommit, approved_date: '2026-01-01T00:00:00Z' },
    ];
    fs.writeFileSync(rbLockPath, JSON.stringify(rbLock, null, 2));
    await runUpstreamRollback(rbRoot, 'barty-motion-graphics', prevCommit);
    const updatedLock = JSON.parse(fs.readFileSync(rbLockPath, 'utf8'));
    t.assert(
      Boolean(updatedLock.approved_baselines['barty-motion-graphics'].vendored_path) &&
        Boolean(updatedLock.approved_baselines['barty-motion-graphics'].notes),
      'rollback preserves vendored_path and notes metadata in approved.lock.json'
    );
    const consistencyErrors = checkRegistryConsistency(rbRoot);
    t.assert(
      consistencyErrors.length === 0,
      'rollback keeps upstreams.json and approved.lock.json consistent',
      consistencyErrors.join('; ')
    );

    // 4. safeJoin symlink escape & ledger path confinement
    const baseDir = path.join(tmp, 'proj');
    const outsideDir = path.join(tmp, 'outside');
    fs.mkdirSync(baseDir, { recursive: true });
    fs.mkdirSync(outsideDir, { recursive: true });
    const secretFile = path.join(outsideDir, 'secret.txt');
    fs.writeFileSync(secretFile, 'top-secret');
    fs.symlinkSync(outsideDir, path.join(baseDir, 'link-out'));
    let symlinkBlocked = false;
    try {
      safeJoin(baseDir, 'link-out', 'secret.txt');
    } catch {
      symlinkBlocked = true;
    }
    t.assert(symlinkBlocked, 'safeJoin rejects symlink escaping baseDir');

    const req = { kind: 'voice', model: 'test', prompt: 'hello' };
    const secretHash = sha256FileSync(secretFile);
    fs.writeFileSync(
      path.join(baseDir, 'generations.json'),
      JSON.stringify({
        schema_version: '1.0.0',
        entries: [{
          key: generationKey(req),
          kind: req.kind,
          model: req.model,
          prompt: req.prompt,
          seed: null,
          params: {},
          file: '../outside/secret.txt',
          file_hash: secretHash,
          cost_cents: 0,
          created_at: new Date().toISOString(),
        }],
      })
    );
    t.assert(findGeneration(baseDir, req) === null, 'findGeneration refuses path escaping projectDir');
    const insideFile = path.join(baseDir, 'clip.bin');
    const multiChunk = Buffer.alloc(1024 * 1024 + 12345, 0xab);
    fs.writeFileSync(insideFile, multiChunk);
    const expectedDigest = crypto.createHash('sha256').update(multiChunk).digest('hex');
    t.assert(sha256FileSync(insideFile) === expectedDigest, 'sha256FileSync matches multi-chunk digest');
    t.assert((await sha256File(insideFile)) === expectedDigest, 'sha256File async matches multi-chunk digest');
    recordGeneration(baseDir, req, 'clip.bin', 0);
    t.assert(findGeneration(baseDir, req)?.file === 'clip.bin', 'ledger records and finds valid in-project file');

    // 5. PolicyChecker budget overspend + asset consent/channel/territory + AssetAuditor fail-closed
    const briefWithBudget = {
      budgets: { media_budget_usd: 5, compute_budget_usd: 10 },
    } as unknown as ProjectBrief;
    t.assert(
      PolicyChecker.checkExternalMediaBudget(briefWithBudget, 5).length === 0,
      'PolicyChecker allows spend within positive media_budget_usd'
    );
    t.assert(
      PolicyChecker.checkExternalMediaBudget(briefWithBudget, 5.01).some(v => v.code === 'MEDIA_BUDGET_EXCEEDED'),
      'PolicyChecker blocks spend exceeding positive media_budget_usd'
    );

    const manifestRights: AssetManifest = {
      schema_version: '1.0.0',
      assets: [{
        asset_id: 'a1',
        content_hash: 'sha256:' + '0'.repeat(64),
        local_path: 'a.png',
        source: 'stock',
        rights_evidence: 'invoice-1',
        consent_obtained: false,
        permitted: { client: 'acme', channels: ['youtube'], territories: ['EU'] },
        attribution_required: false,
        status: 'approved',
      }],
    };
    const rightsViolations = PolicyChecker.checkAssets(manifestRights, 'acme', { channel: 'tiktok', territory: 'US' });
    const codes = new Set(rightsViolations.map(v => v.code));
    t.assert(codes.has('ASSET_CONSENT_MISSING'), 'PolicyChecker blocks asset without consent_obtained');
    t.assert(codes.has('ASSET_CHANNEL_MISMATCH'), 'PolicyChecker blocks asset on unpermitted channel');
    t.assert(codes.has('ASSET_TERRITORY_MISMATCH'), 'PolicyChecker blocks asset in unpermitted territory');

    const emptyAuditDir = path.join(tmp, 'empty-audit');
    fs.mkdirSync(emptyAuditDir, { recursive: true });
    t.assert(!AssetAuditor.auditManifest(emptyAuditDir).valid, 'AssetAuditor fails closed when manifest.json is missing');
    fs.writeFileSync(path.join(emptyAuditDir, 'manifest.json'), JSON.stringify({ assets: [{ asset_id: 123 }] }));
    t.assert(!AssetAuditor.auditManifest(emptyAuditDir).valid, 'AssetAuditor fails closed on malformed manifest schema');

    // 6. Webhook SSRF protection
    const payload = NotificationDispatcher.formatEvent('render.completed', 'test-proj');
    for (const blockedUrl of [
      'https://127.0.0.1/hook',
      'https://localhost/hook',
      'https://169.254.169.254/latest/meta-data',
      'https://192.168.1.10/hook',
      'https://[::1]/hook',
    ]) {
      let rejected = false;
      try {
        await NotificationDispatcher.send(payload, blockedUrl);
      } catch (err) {
        rejected = /blocked private\/loopback/i.test((err as Error).message);
      }
      t.assert(rejected, `NotificationDispatcher blocks SSRF target ${blockedUrl}`);
    }

    // 7. Offline setupSfxEnv refuses before deleting existing venv
    const fakeCache = path.join(tmp, 'cache');
    const fakeVenv = path.join(fakeCache, 'sfx-venv');
    fs.mkdirSync(fakeVenv, { recursive: true });
    const sentinel = path.join(fakeVenv, 'sentinel.txt');
    fs.writeFileSync(sentinel, 'keep-me');
    let offlineThrew = false;
    try {
      setupSfxEnv({ force: true, env: { ...process.env, MGVIDEO_CACHE_DIR: fakeCache, MGVIDEO_OFFLINE: '1' } });
    } catch (err) {
      offlineThrew = /MGVIDEO_OFFLINE/i.test((err as Error).message);
    }
    t.assert(offlineThrew && fs.existsSync(sentinel), 'setupSfxEnv --force offline preserves existing venv');

    // 8. Concat & filter newline rejection
    let concatRejected = false;
    try { concatListLine('/tmp/a\nfile /etc/passwd'); } catch { concatRejected = true; }
    t.assert(concatRejected, 'concatListLine rejects newline injection');
    let filterRejected = false;
    try { escapeFilterValue('a\nb'); } catch { filterRejected = true; }
    t.assert(filterRejected, 'escapeFilterValue rejects newline injection');

    // 9. Canonical render hash ignores settings key order & BrollFpsSchema rejects invalid rationals
    const inputHashes = { brief_hash: 'a', brand_hash: 'b', claims_hash: 'c', assets_hash: 'd', scenes_hash: 'e' };
    const settingsA: RenderSettings = {
      width: 1080, height: 1920, fps: 30, format: 'mp4', transparent: false,
      audio_sample_rate: 48000, audio_channels: 2, target_loudness_lufs: -16, true_peak_ceiling_db: -1,
    };
    const settingsB: RenderSettings = {
      true_peak_ceiling_db: -1, target_loudness_lufs: -16, audio_channels: 2, audio_sample_rate: 48000,
      transparent: false, format: 'mp4', fps: 30, height: 1920, width: 1080,
    };
    t.assert(
      computeCanonicalRenderHash('0.1.0', 'lock1', 'hyperframes', inputHashes, settingsA) ===
        computeCanonicalRenderHash('0.1.0', 'lock1', 'hyperframes', inputHashes, settingsB),
      'computeCanonicalRenderHash is invariant to RenderSettings key order'
    );
    t.assert(BrollFpsSchema.safeParse('30000/1001').success, 'BrollFpsSchema accepts valid rational 30000/1001');
    t.assert(!BrollFpsSchema.safeParse('0/0').success, 'BrollFpsSchema rejects 0/0');
    t.assert(!BrollFpsSchema.safeParse('30000/0').success, 'BrollFpsSchema rejects division by zero');
    t.assert(!BrollFpsSchema.safeParse('999999').success, 'BrollFpsSchema rejects >240 fps string');

    // 10. Motion adapter registered in capabilities.json
    const caps = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'registry', 'capabilities.json'), 'utf8')) as {
      adapters: Array<{ id: string; status: string }>;
    };
    t.assert(
      caps.adapters.some(a => a.id === 'motion' && a.status === 'active'),
      'registry/capabilities.json lists active motion adapter'
    );
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
