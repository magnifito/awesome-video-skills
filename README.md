# Magnifito Super Video Repository

> Maintained video production toolkit with schema-driven contracts, pinned renderer adapters, and tracked upstreams.
> Prepared for Kiril Kirov and the Magnifito team.

## Overview

Magnifito Super Video provides an end-to-end production architecture that turns client briefs into checked storyboards, reproducible render projects, and cryptographically verified delivery packages.

External open-source motion graphics and video repositories are tracked by immutable commit hashes in an isolated registry. Production execution is mediated through **10 canonical Magnifito skills** and a deterministic CLI tool (`mgvideo`).

---

## Key Architectural Principles

1. **Schema-Driven Contracts**:
   All project inputs, brands, claims, assets, timelines, render requests, and review records follow strict, versioned schemas (`packages/contracts`). Unsupported schemas fail early.
2. **Canonical Hash Caching**:
   Render cache keys are computed strictly from canonical inputs (`brief`, `brand`, `claims`, `assets`, `scene-plan`, and render settings). Operational timestamps and run identifiers are excluded to guarantee deterministic reproducibility.
3. **Factual Claims Integrity**:
   Every visual claim, price, discount, or feature must link directly to an approved entry in `claims.json`. Modifying factual copy invalidates prior review approvals.
4. **Zero-Budget External Call Protection**:
   `media_budget_usd` defaults to `$0.00`. Paid external media or transcription APIs cannot be dispatched without explicit authorization.
5. **Dual-Timeline Preservation**:
   Original raw footage and edited timeline presentation times are tracked independently (microseconds and half-open frame intervals `[start, end)`), ensuring B-roll and transcript timing stay aligned across cuts.
6. **Strict Skill Allowlist**:
   Agent skill packager exclusively distributes the 10 canonical Magnifito skills, preventing vendor leaks and recursive discovery collisions.

---

## Repository Portfolio & Tracked Upstreams

All 15 repositories are tracked by immutable commit hash in `registry/upstreams.json`.
Approved baselines are recorded separately in `registry/approved.lock.json`.

| Repository | Observed Commit | License | Magnifito Production Role |
| :--- | :--- | :--- | :--- |
| **Barty Bart Motion Graphics** | `3d83d987d658601d8a1269eb691622bdcd427335` | MIT | B-roll engine & sound utilities |
| **Charlie Motion Graphics Skills**| `229022ebca76972e119e36ada23a1648d51665ab` | MIT | Creative direction & brand intake recipes |
| **HyperFrames** | `54cdf397dfc8193637815e9e8e959d30bdc572e3` | Apache-2.0 | **Primary Default Renderer**, approved at `5c5794287bd0dc2c94f238ca89f4752ecaa045a2` |
| **Video Shotcraft** | `28c4648da7ad101cfdce7dd0576d646dca8dc439` | MIT | Shot recipes & visual rhythm |
| **Herk Edit Kit** | `10511e5af86fc47756ea89803b397422e2d89284` | MIT | Footage editing & transcript retiming |
| **Noam SaaS Product Demo** | `c93c00ff44a65eea25ac1bb773a4565c68893ff9` | MIT | Music-led software demonstrations |
| **Official Remotion Skills** | `10b5cd071dbddba63e0cf14f651a0dea529eae53` | Remotion Co. | Isolated alternative profile (tracked) |
| **Iart B-Roll Skills** | `bcd56742a8a99edaa699a6f7bc5a45922a8ec567` | MIT | Speech-timed canvas overlays |
| **Iart Ecommerce Video Skills** | `a430fbbb7660783c421ad0a145bcc1c98d6f0b7b` | MIT | Retail offers & batch commerce |
| **Noam HTML Product Video** | `dfbe716495abfad263b2b8c783c21b3940b8e225` | MIT | Lightweight HTML video experimental reference |
| **Revideo** | `b5de67a009a55aa2768a1e178b0446b2479a0b4e` | MIT | Headless TypeScript framework (watchlist) |
| **Motion Canvas** | `7b91435c301d530351dcf5ebb91dd139c002e405` | MIT / GPLv3 | Vector animation framework (watchlist) |
| **VisualxIntelligence Motion Tools** | `ecd79a9ddb42c3ddf2de4a5a124f146a4d6d66a4` | MIT | Nine motion skills vendored as data: timing, render QA, beat reels, lower thirds, word-timed b-roll |
| **raea Skills** | `de0767b1f8cd57497944c48eb3de581a7449abc8` | Apache-2.0 | Craft guides vendored as data: quality floor, P0-P3 rubric, modes, revision verbs, motion and sound numbers |
| **raea** | `c72717a635538f95c1c53c3b47d4c32a8b8bfa7c` | FSL-1.1-ALv2 | GPU engine watchlist for quality checks and transcript-based cutting |

---

## The 10 Canonical Magnifito Skills

1. **`magnifito-video`** (Router): Classifies jobs, validates prerequisites, coordinates specialist skills.
2. **`magnifito-brand`**: Ingests brand profile, enforces contrast, verifies Cyrillic typography support.
3. **`magnifito-storyboard`**: Converts brief and approved claims into timed, recipe-driven scene plans.
4. **`magnifito-promo`**: Renders launch films, offers, and kinetic explainers using HyperFrames.
5. **`magnifito-product-demo`**: Demonstrates real software UI flows with smooth cursor choreography.
6. **`magnifito-edit`**: Cuts and retimes video footage while preserving dual-timeline mappings.
7. **`magnifito-broll`**: Generates speech-timed transparent overlays and callouts outside the face zone.
8. **`magnifito-audio`**: Transcribes narration, ducks music, and normalizes audio to `-16.0 LUFS` / `-1.0 dBFS`.
9. **`magnifito-variants`**: Adapts layouts to `9:16`, `16:9`, `1:1`, processes Cyrillic copy, and runs commerce batches.
10. **`magnifito-deliver`**: Audits render outputs with ffprobe, verifies rights, and packages signed deliveries.

### Install the skills in Claude Code

The repository is a Claude Code plugin marketplace. Install all ten skills in one step:

```
/plugin install magnifito-video-skills --marketplace magnifito/awesome-video-skills
```

On Claude Code older than 2.1.275, add the marketplace first:

```
/plugin marketplace add magnifito/awesome-video-skills
/plugin install magnifito-video-skills@magnifito-video
```

The skills drive the `mgvideo` CLI, so install it and the media tools too:

```sh
git clone https://github.com/magnifito/awesome-video-skills && cd awesome-video-skills
npm ci && npm run build && npm link
brew install ffmpeg librsvg   # or your platform's packages
mgvideo doctor
```

Update later with `/plugin marketplace update magnifito-video`.

The plugin also ships one hook (`hooks/hooks.json`): after Claude edits a project file
(`scene-plan.json`, `brand.json`, ...) of a HyperFrames or html project, it runs
`mgvideo check <project> --quick` and hands any clipped, hidden, small, low-contrast or rushed text
back to Claude. It stays silent when the text is clean or `mgvideo` is not installed.

---

## Showcase

Eleven example videos, one per video type, made with these skills for Magnifito as the demo
client. The [showcase site](https://magnifito.github.io/awesome-video-skills/) also has a style
gallery (17 clips, one per visual recipe, `showcase/s*`), 24 format and finishing clips (one
finishing command each, `showcase/f*`) and 4 side-by-side variations (`showcase/v*`), including
a [monochrome print proof](showcase/v04-agency-overprint/). The agency editions add a [moving print poster](showcase/a01-agency-overprint/),
a [one-control design teardown](showcase/a02-agency-field-notes/), and a [workshop opener](showcase/a03-agency-intersections/).
The [agency asset guide](skills/magnifito-video/reference/agency-assets.md) includes a sonic identity, bilingual menu, NASA archive trailer, pixel-art game teaser and looping book jacket. The screening room adds programmes in optical play, sound and invented worlds. Its [three moth studies](skills/magnifito-variants/reference/moves.md#explore-three-directions-from-one-motif) turn the same subject into a museum exhibit, a radio ident and a mystery invitation. Search the catalogue by subject, asset type or skill.
Some cards also link the review files their run produced: a
storyboard sheet, brand checks, the `validate` and `chapters` output. The full definition is
[docs/plans/showcase-videos.md](docs/plans/showcase-videos.md).

| | | |
| :---: | :---: | :---: |
| [![Branded promo](showcase/videos/01-branded-promo.jpg)](showcase/01-branded-promo/)<br>Branded promo | [![Product demo](showcase/videos/02-product-demo.jpg)](showcase/02-product-demo/)<br>Product demo | [![Talking-head edit](showcase/videos/03-talking-head-edit.jpg)](showcase/03-talking-head-edit/)<br>Talking-head edit |
| [![Commerce variants](showcase/videos/04-commerce-variants.jpg)](showcase/04-commerce-variants/)<br>Commerce variants | [![Multilingual explainer](showcase/videos/05-multilingual-explainer.jpg)](showcase/05-multilingual-explainer/)<br>Multilingual explainer | [![Motion graphics](showcase/videos/06-motion-graphics.jpg)](showcase/06-motion-graphics/)<br>Motion graphics |
| [![B-roll](showcase/videos/07-broll.jpg)](showcase/07-broll/)<br>B-roll over a speaker | [![Sound pass](showcase/videos/08-sound-pass.jpg)](showcase/08-sound-pass/)<br>Sound pass | [![Object cut-out](showcase/videos/09-object-cutout.jpg)](showcase/09-object-cutout/)<br>Object cut-out |
| [![Storyboard animatic](showcase/videos/10-storyboard-animatic.jpg)](showcase/10-storyboard-animatic/)<br>Storyboard animatic | [![AI presenter](showcase/videos/11-ai-presenter.jpg)](showcase/11-ai-presenter/)<br>AI presenter (AI-generated, fictional) | |

Each folder under `showcase/` holds a `showcase.json` recipe: the prompt to give Claude Code,
the exact commands, and the config files they read. Its `README.md` shows both. To recreate an
example exactly as committed:

```sh
npm run showcase -- 06-motion-graphics   # one example
npm run showcase                         # all 55
```

The `showcase` test suite checks every recipe and runs ffprobe on every committed video. Set
`MGVIDEO_TEST_SHOWCASE=1` to re-render them all as an end-to-end test. Footage in the
talking-head, B-roll and cut-out examples is synthetic, generated by the recipe. The AI presenter
(`11-ai-presenter`) is a photoreal but fictional person generated by daVinci-MagiHuman from a text
prompt and labelled as AI-generated on screen; the clip is committed, made by
`tools/avatar/generate_mira_ai.py`, so the recipe renders without the model. Licences are in
[notices/THIRD_PARTY_NOTICES.md](notices/THIRD_PARTY_NOTICES.md).

---

## CLI Surface (`mgvideo`)

```bash
# 1. Environment & Tools Diagnostics
mgvideo doctor

# 2. Inspect Tracked Sources, Baselines & Capabilities
mgvideo catalog

# 3. Initialize a New Project Workspace
mgvideo init projects/my-promo --workflow branded-promo --language bg --duration 15

# 4. Generate Claims-Linked Scene Plan
mgvideo plan projects/my-promo

# 5. Render Video via Pinned Adapter
mgvideo render projects/my-promo --format 9:16

# 5a. Transcribe Speech Locally (faster-whisper; `mgvideo setup transcribe` once) and Cut by Lines
mgvideo transcribe raw.mp4 -l bg -o transcript.json
mgvideo edit cut raw.mp4 -t transcript.json -k keep.txt -o edl.json

# 5b. Check On-Screen Text Without Rendering (silent when clean; the plugin runs it after edits)
mgvideo check projects/my-promo --quick

# 6. Validate Output Files, ffprobe Specs & Claims Verification
mgvideo validate latest --project projects/my-promo   # or a run id; --out report.txt saves the report

# 6b. Blind Review: numbered frame sheets for a reviewer that sees no code; pass decided in code
mgvideo review prepare latest -p projects/my-promo && mgvideo review judge latest -p projects/my-promo

# 7. Package and Sign Delivery Bundle with Three-Role Sign-off & Cost Breakdown
mgvideo package <run-id> --project projects/my-promo --reviewer "Kiril Kirov"

# 8. Audit Production & Agent Costs
mgvideo cost <run-id> --project projects/my-promo

# 9. Multi-SKU Commerce Batch with Automatic Caching & Retry Tracking
mgvideo batch fixtures/commerce-batch/catalog.json

# 10. Check Tracked Upstreams for Changes (Read-only, no untrusted execution)
mgvideo upstream check

# 11. Create Candidate Proposal for Upstream Update
mgvideo upstream propose hyperframes

# 12. Roll Back an Approved Baseline
mgvideo upstream rollback hyperframes <commit-sha>
```

---

## Toolkit Hygiene

- **Skill lint** runs inside `npm run package:skills`. It checks the following:
  - frontmatter `name` matches the folder;
  - `description` is at most 1024 characters;
  - `metadata.tested-against` matches the toolkit version;
  - every `mgvideo` command a skill names exists.

  It also warns about hard-coded hex colours and "always use" or "the best" in skill text.
  A line marked `opinion-ok: <reason>` is exempt.
- **CLI help snapshot**: `npm run cli:snapshot` writes `tools/packaging/cli-help.snapshot.txt`.
  Commit it with every CLI change; the `tooling` suite fails when it is stale.
- **Coverage ladder**: `registry/capabilities.json` rates each skill from D0 (named) to D4
  (an evaluation shows a fresh agent doing it from the skill alone), with evidence.
- **Offline switch**: with `MGVIDEO_OFFLINE=1`, every network use is refused by name: pip
  installs, upstream checks, webhooks and model downloads. Models already in the Hugging Face
  cache still load.
- **Generation ledger**: `mgvideo ledger add|find|list <project>` records each generated asset in
  `<project>/generations.json`. The key is made from kind, model, prompt, seed and parameters, so
  the same generation is reused instead of paid for again. `mgvideo cost` adds up the spend.

## Running Evaluations

Run the automated test suite verifying end-to-end rendering, Bulgarian Cyrillic support, factual copy revision gates, and cache reproducibility:

```bash
npm run build
npx tsx evaluations/runner.ts
```

All fixtures are stored in `fixtures/`:
- `fixtures/promo-bulgarian-15s`: 15s vertical promo with Cyrillic copy.
- `fixtures/product-demo-saas`: SaaS interface tour with feature claims.
- `fixtures/talking-head-edit`: Dual-timeline interview cut with transcript mapping.
- `fixtures/commerce-batch`: Multi-SKU commerce batch with retry states.

