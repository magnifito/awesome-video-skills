/**
 * Builds the static multi-page GitHub Pages site into `_site/` from the showcase recipes and the
 * committed videos. Generates:
 *   - `index.html`                    Gallery cover, programmes, search and full film index
 *   - `films/<id>/index.html`         Dedicated interactive page for each film with full instructions
 *   - `programmes/<slug>/index.html`  Dedicated playlist + batch instructions page per programme
 *   - `sections/<key>/index.html`     Dedicated group page with in-group search and instructions
 *
 * Usage: tsx site/build.ts [outDir]   (default: _site)
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  ARTIFACTS_DIR, REPO_ROOT, SECTIONS, SHOWCASE_DIR, VIDEOS_DIR,
  listProjects, loadMeta, sectionOf, type Section, type ShowcaseMeta,
} from '../showcase/lib.js';

const REPO_URL = 'https://github.com/magnifito/awesome-video-skills';
const outDir = path.resolve(REPO_ROOT, process.argv[2] ?? '_site');

function esc(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function copyBlock(id: string, label: string, bodyHtml: string, ariaName: string): string {
  return `<div class="copyable step-block">
    <div class="copy-head">
      <p class="label">${label}</p>
      <span class="copy">
        <button type="button" class="copy-button" command="--copy" commandfor="${esc(id)}" aria-label="${esc(ariaName)}">Copy</button>
        <span class="tip" role="status"></span>
      </span>
    </div>
    ${bodyHtml}
  </div>`;
}

function layoutShell(opts: {
  title: string;
  description: string;
  root: string;
  body: string;
  extraScripts?: string;
}): string {
  const { title, description, root, body, extraScripts = '' } = opts;
  return `<!doctype html>
<html lang="en" data-lavish-annotate="off">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="stylesheet" href="${root}assets/gallery.css">
</head>
<body>
<a class="skip" href="#main-content">Skip to content</a>
<div class="masthead wrap"><a class="wordmark" href="${root}">Magnifito</a><span>Film collection</span><a class="repo" href="${REPO_URL}">Source &amp; toolkit ↗</a></div>
${body}
<footer class="wrap"><div><strong>Magnifito Video Skills</strong><p>Each film and group page includes its prompt, render commands and credits.</p></div><div><h2>Install the toolkit</h2><pre><code>/plugin install magnifito-video-skills --marketplace magnifito/awesome-video-skills</code></pre></div></footer>
<script src="${root}assets/interactive.js" defer></script>
${extraScripts}
</body></html>`;
}

function card(meta: ShowcaseMeta, root: string): string {
  const { width, height, duration_seconds, audio } = meta.expect;
  const folder = `${REPO_URL}/tree/main/showcase/${meta.id}`;
  const filmHref = `${root}films/${esc(meta.id)}/`;
  return `
  <article class="card" id="${esc(meta.id)}">
    <div class="frame">
      <video aria-label="${esc(meta.title)}" controls ${audio ? '' : 'muted '}playsinline preload="none" poster="${root}videos/${esc(meta.id)}.jpg">
        <source src="${root}videos/${esc(meta.id)}.mp4" type="video/mp4">
      </video>
    </div>
    <div class="body">
      <p class="eyebrow">${esc(meta.type)}</p>
      <h3><a href="${filmHref}" style="text-decoration:none">${esc(meta.title)}</a></h3>
      <p class="caption">${esc(meta.caption)}</p>
      <ul class="facts">
        <li><code>${esc(meta.skill)}</code></li>
        <li>engine <code>${esc(meta.engine)}</code></li>
        <li>${width}×${height} · ${duration_seconds} s · ${audio ? 'sound' : 'silent'}</li>
        ${meta.synthetic_footage ? '<li class="note">synthetic footage</li>' : ''}
      </ul>
      <div class="card-actions">
        <a class="open-link" href="${filmHref}">Open film &amp; instructions →</a>
        <a href="${folder}">Source ↗</a>
      </div>
      <details style="margin-top:10px">
        <summary>Quick recipe</summary>
        <p class="label">Prompt for Claude Code</p>
        <blockquote>${esc(meta.prompt).replace(/\n/g, '<br>')}</blockquote>
        <p class="label">Or one command from the repo root</p>
        <pre><code>npm run showcase -- ${esc(meta.id)}</code></pre>
        <p class="label">The steps it runs, from <a href="${folder}">showcase/${esc(meta.id)}/</a></p>
        <pre><code>${meta.commands.map(esc).join('\n')}</code></pre>
      </details>
      ${meta.artifacts.length ? `<p class="label">Behind the clip</p>
      <ul class="artifacts">${meta.artifacts.map(a => `<li><a href="${root}artifacts/${esc(meta.id)}/${esc(path.basename(a.path))}">${esc(a.label)}</a></li>`).join('')}</ul>` : ''}
    </div>
  </article>`;
}

function section(key: Section, items: ShowcaseMeta[], root: string): string {
  if (!items.length) return '';
  return `<section class="group" id="${key}">
  <div class="group-head-row">
    <h2 class="group-title">${esc(publicSections[key].title)} <span>${items.length}</span></h2>
    <a class="group-page-link" href="${root}sections/${key}/">Open group page &amp; instructions →</a>
  </div>
  <p class="group-blurb">${esc(publicSections[key].blurb)}</p>
  <div class="film-grid">
${items.map(m => card(m, root)).join('\n')}
  </div>
</section>`;
}

interface Programme {
  title: string;
  description: string;
  projects: string[];
}

// Curated sequences group films by a decision the viewer can try in another brief.
const programmes: Programme[] = [
  { title: 'Client commissions', description: 'Independent visual identities for editorial, product and cultural briefs.', projects: ['s03', 's01', 's06', 's08', 's13', 's17'] },
  { title: 'Material studies', description: 'Paper, light and dye become the subjects of the film.', projects: ['a25', 'a18', 'a06', 'a08', 'a14'] },
  { title: 'Optical play', description: 'Watch surfaces fold, change and slip into register.', projects: ['a17', 'a16', 'a18', 'a01', 'a08', 'a13'] },
  { title: 'Sound in motion', description: 'Compare how attacks, space and silence shape the picture.', projects: ['a26', 'a19', 'a20', 'a21', 'a07', '08'] },
  { title: 'Invented worlds', description: 'Follow a clue, a gesture or a choice through a constructed scene.', projects: ['a22', 'a23', 'a24', 'a05', 'a11', 'a12'] },
  { title: 'Moth studies', description: 'One motif takes three jobs: museum specimen, radio signal and literary clue.', projects: ['a16', 'a21', 'a22'] },
];

const sectionOrder: Section[] = ['styles', 'agency', 'formats', 'variations', 'main'];
const publicSections = {
  ...SECTIONS,
  styles: { title: 'Client identities', blurb: 'Fourteen fictional clients, each with its own lettering, palette, artwork and motion brief.' },
  main: { title: 'Toolkit demonstrations', blurb: 'Production workflows shown with the Magnifito demo account.' },
};

const sectionGuides: Record<Section, string> = {
  styles: 'Each client identity demonstrates a single visual recipe in isolation. Open any film page to copy its Claude Code prompt, inspect its style tokens, or re-render it locally.',
  agency: 'Standalone agency editions and narrated editorial films built with bespoke Canvas/SVG motion and custom sound design. Open any film to inspect its script, source files, and render pipeline.',
  formats: 'Reframing, grading, speed, audio cleanup, watermarking, and delivery finishing commands applied to source cuts. Use these recipes as drop-in post-production steps.',
  variations: 'Controlled side-by-side comparisons where a single input (tempo, brand profile, renderer engine, or colour treatment) changes.',
  main: 'End-to-end production workflows showing how the Magnifito CLI and canonical skills assemble promos, demos, commerce batches, and sound passes.',
};

interface ResolvedProgramme {
  title: string;
  description: string;
  slug: string;
  films: ShowcaseMeta[];
}

function listProjectFiles(id: string): string[] {
  const dir = path.join(SHOWCASE_DIR, id);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter(f => f !== 'work' && f !== 'runs' && !f.startsWith('.'))
    .sort();
}

function renderIndexPage(metas: ShowcaseMeta[], screenings: ResolvedProgramme[]): string {
  const feature = screenings[0].films[0];
  const companionFilms = ['a26-agency-baseline', 'a25-agency-afterimage'].map(id => {
    const film = metas.find(meta => meta.id === id);
    if (!film) throw new Error(`Missing cover selection: ${id}`);
    return film;
  });
  const featuredProgrammes = screenings.map(({ title, description, slug, films }) => ({
    title, description, slug, ids: films.map(f => f.id),
    feature: { id: films[0].id, title: films[0].title, type: films[0].type, duration: films[0].expect.duration_seconds },
  }));
  const body = `
<header id="top" class="wrap">
  <div class="title-row"><h1>Motion <i>Almanac</i></h1><a href="#main-content" class="count-link">Index of ${metas.length} films ↓</a></div>
  <div class="screening">
    <div class="lead">
      <video id="screen-film" controls playsinline preload="metadata" poster="videos/${esc(feature.id)}.jpg" aria-label="${esc(feature.title)}" src="videos/${esc(feature.id)}.mp4"></video>
      <div class="lead-copy"><div><p id="screen-facts" class="label">${esc(feature.type)} · ${feature.expect.duration_seconds} s</p><h2 id="screen-title">${esc(feature.title)}</h2></div><a id="feature-link" href="films/${esc(feature.id)}/">Open film &amp; instructions →</a></div>
    </div>
    <div class="cover-pair">
      ${companionFilms.map(film => `<a href="films/${esc(film.id)}/" class="cover-link"><img alt="" src="videos/${esc(film.id)}.jpg"><span>${esc(film.title)}</span><small>${esc(film.type)} →</small></a>`).join('')}
    </div>
    <aside class="edit"><h2>Programmes</h2><div class="lineup">
      ${screenings.map((p, i) => `<a href="programmes/${esc(p.slug)}/" data-programme="${i}" aria-current="${i === 0}"><img width="80" height="50" alt="" src="videos/${esc(p.films[0].id)}.jpg"><span>${esc(p.title)}</span><small>${p.films.length} films</small></a>`).join('')}
    </div><p id="screen-note">${esc(screenings[0].description)}</p><a id="programme-link" href="programmes/${esc(screenings[0].slug)}/">Open programme page (${screenings[0].films.length} films) →</a></aside>
  </div>
</header>
<main id="main-content" class="wrap">
  <div id="catalogue" class="catalogue-head"><h2>The film index</h2><div class="search" hidden><label for="gallery-query">Find examples</label><input id="gallery-query" type="search" placeholder="Search title, subject or skill"></div></div>
  <nav class="browse" aria-label="Gallery sections">${sectionOrder.map(key => `<a href="#${key}">${esc(publicSections[key].title)}</a>`).join('')}</nav>
  <div class="tools" hidden><label for="programme-filter">Programme</label><select id="programme-filter"><option value="">All films</option>${screenings.map((p, i) => `<option value="${i}">${esc(p.title)}</option>`).join('')}</select><span id="matches" role="status"></span><button hidden id="reset" type="button">Clear filters</button></div>
  ${sectionOrder.map(key => section(key, metas.filter(m => sectionOf(m.id) === key), '')).join('\n')}
</main>`;
  return layoutShell({
    title: 'Motion Almanac · Magnifito Video Skills',
    description: `Explore ${metas.length} playable motion studies, with dedicated pages, prompts, render commands and downloadable assets.`,
    root: '',
    body,
    extraScripts: `<script type="application/json" id="programmes">${JSON.stringify(featuredProgrammes).replace(/</g, '\\u003c')}</script>\n<script src="assets/gallery.js" defer></script>`,
  });
}

function renderFilmPage(
  meta: ShowcaseMeta,
  sectionFilms: ShowcaseMeta[],
  screenings: ResolvedProgramme[],
): string {
  const root = '../../';
  const sec = sectionOf(meta.id);
  const secInfo = publicSections[sec];
  const { width, height, duration_seconds, audio } = meta.expect;
  const folder = `${REPO_URL}/tree/main/showcase/${meta.id}`;
  const idx = sectionFilms.findIndex(f => f.id === meta.id);
  const prev = idx > 0 ? sectionFilms[idx - 1] : null;
  const next = idx >= 0 && idx < sectionFilms.length - 1 ? sectionFilms[idx + 1] : null;
  const memberProgrammes = screenings.filter(p => p.films.some(f => f.id === meta.id));
  const files = listProjectFiles(meta.id);
  const related = sectionFilms.filter(f => f.id !== meta.id).slice(0, 3);

  const body = `
<main id="main-content" class="wrap">
  <nav class="crumb" aria-label="Breadcrumb">
    <a href="${root}">All films</a> <span>/</span>
    <a href="${root}sections/${sec}/">${esc(secInfo.title)}</a> <span>/</span>
    <span aria-current="page">${esc(meta.id)}</span>
  </nav>
  <header class="page-head">
    <p class="eyebrow">${esc(meta.type)} · ${width}×${height} · ${duration_seconds} s · ${audio ? 'sound' : 'silent'}</p>
    <h1>${esc(meta.title)}</h1>
    <p class="lead-blurb">${esc(meta.caption)}</p>
    <ul class="facts" style="margin-top:14px">
      <li>skill <code>${esc(meta.skill)}</code></li>
      <li>engine <code>${esc(meta.engine)}</code></li>
      ${memberProgrammes.map(p => `<li>programme <a href="${root}programmes/${esc(p.slug)}/">${esc(p.title)}</a></li>`).join('')}
      ${meta.synthetic_footage ? '<li class="note">synthetic footage</li>' : ''}
    </ul>
  </header>

  <div class="detail-grid">
    <section class="theater" aria-label="Video player">
      <video id="detail-video" aria-label="${esc(meta.title)}" controls ${audio ? '' : 'muted '}playsinline preload="metadata" poster="${root}videos/${esc(meta.id)}.jpg" src="${root}videos/${esc(meta.id)}.mp4"></video>
      <div class="player-bar">
        <div class="rate-group" role="group" aria-label="Playback speed">
          <span>Speed:</span>
          ${[0.5, 0.75, 1, 1.25, 1.5].map(r => `<button type="button" class="ctrl-btn" data-rate="${r}" aria-pressed="${r === 1}">${r}×</button>`).join('')}
        </div>
        <button type="button" id="toggle-loop" class="ctrl-btn" aria-pressed="false">Loop: Off</button>
      </div>

      ${meta.artifacts.length ? `<div style="margin-top:20px">
        <p class="label">Behind the clip (downloadable artifacts)</p>
        <ul class="artifacts">${meta.artifacts.map(a => `<li><a href="${root}artifacts/${esc(meta.id)}/${esc(path.basename(a.path))}">${esc(a.label)}</a></li>`).join('')}</ul>
      </div>` : ''}

      ${files.length ? `<div style="margin-top:20px">
        <p class="label">Editable project files in <a href="${folder}">showcase/${esc(meta.id)}/</a></p>
        <ul class="files-list">${files.map(f => `<li><a href="${REPO_URL}/blob/main/showcase/${esc(meta.id)}/${esc(f)}"><code>${esc(f)}</code></a></li>`).join('')}</ul>
      </div>` : ''}

      ${meta.credits.length ? `<div style="margin-top:20px">
        <p class="label">Credits &amp; licences</p>
        <ul class="credits-list">${meta.credits.map(c => `<li>${esc(c)}</li>`).join('')}</ul>
      </div>` : ''}
    </section>

    <aside class="instructions-panel" aria-label="Recreation instructions">
      <h2>Instructions &amp; recipe</h2>
      ${copyBlock(
        'prompt-text',
        '1. Prompt for Claude Code (with plugin installed)',
        `<blockquote id="prompt-text">${esc(meta.prompt).replace(/\n/g, '<br>')}</blockquote>`,
        'Copy Claude Code prompt',
      )}
      ${copyBlock(
        'one-cmd',
        '2. Recreate locally in one command',
        `<pre tabindex="0"><code id="one-cmd">npm run showcase -- ${esc(meta.id)}</code></pre>`,
        'Copy recreate command',
      )}
      ${copyBlock(
        'step-cmds',
        `3. Exact pipeline commands (run inside <a href="${folder}">showcase/${esc(meta.id)}/</a>)`,
        `<pre tabindex="0"><code id="step-cmds">${meta.commands.map(esc).join('\n')}</code></pre>`,
        'Copy pipeline commands',
      )}
      ${copyBlock(
        'install-cmd',
        '4. Install the Magnifito skills in Claude Code',
        `<pre tabindex="0"><code id="install-cmd">/plugin install magnifito-video-skills --marketplace magnifito/awesome-video-skills</code></pre>`,
        'Copy plugin install command',
      )}
    </aside>
  </div>

  <nav class="prev-next" aria-label="Adjacent films">
    <div>${prev ? `<a href="${root}films/${esc(prev.id)}/">← Previous: ${esc(prev.title)}</a>` : `<a href="${root}sections/${sec}/">← Back to ${esc(secInfo.title)}</a>`}</div>
    <div>${next ? `<a href="${root}films/${esc(next.id)}/">Next: ${esc(next.title)} →</a>` : `<a href="${root}">All films →</a>`}</div>
  </nav>

  ${related.length ? `<section class="related-section">
    <h2>More in ${esc(secInfo.title)}</h2>
    <div class="film-grid">
      ${related.map(r => card(r, root)).join('\n')}
    </div>
  </section>` : ''}
</main>`;

  return layoutShell({
    title: `${meta.title} · Motion Almanac`,
    description: meta.caption,
    root,
    body,
  });
}

function renderProgrammePage(programme: ResolvedProgramme, allProgrammes: ResolvedProgramme[]): string {
  const root = '../../';
  const first = programme.films[0];
  const batchCmd = programme.films.map(f => `npm run showcase -- ${f.id}`).join(' && \\\n');
  const otherProgrammes = allProgrammes.filter(p => p.slug !== programme.slug);

  const body = `
<main id="main-content" class="wrap">
  <nav class="crumb" aria-label="Breadcrumb">
    <a href="${root}">All films</a> <span>/</span>
    <span>Programmes</span> <span>/</span>
    <span aria-current="page">${esc(programme.title)}</span>
  </nav>
  <header class="page-head">
    <p class="eyebrow">Curated programme · ${programme.films.length} films</p>
    <h1>${esc(programme.title)}</h1>
    <p class="lead-blurb">${esc(programme.description)}</p>
  </header>

  <section class="playlist-grid" aria-label="Interactive programme player">
    <div class="theater">
      <video id="playlist-video" controls playsinline preload="metadata" poster="${root}videos/${esc(first.id)}.jpg" src="${root}videos/${esc(first.id)}.mp4" aria-label="${esc(first.title)}"></video>
      <div class="lead-copy">
        <div>
          <p id="playlist-facts" class="label">${esc(first.type)} · ${first.expect.duration_seconds} s</p>
          <h2 id="playlist-title" style="font:normal clamp(22px,2.4vw,34px)/1.12 var(--serif)">${esc(first.title)}</h2>
        </div>
        <a id="playlist-open" class="open-link" href="${root}films/${esc(first.id)}/">Open film &amp; instructions →</a>
      </div>
    </div>
    <div class="playlist-list" aria-label="Films in this programme">
      ${programme.films.map((f, i) => `<a href="${root}films/${esc(f.id)}/" data-play-id="${esc(f.id)}" data-play-title="${esc(f.title)}" data-play-facts="${esc(f.type)} · ${f.expect.duration_seconds} s" data-play-href="${root}films/${esc(f.id)}/" data-media-base="${root}videos/" aria-current="${i === 0}"><img alt="" src="${root}videos/${esc(f.id)}.jpg"><span>${esc(f.title)}</span><small>${f.expect.duration_seconds} s</small></a>`).join('')}
    </div>
  </section>

  <section class="group-instructions" aria-label="Programme instructions">
    <h2>Recreate this programme locally</h2>
    <p>Select any film above to preview it in the player, open any film page for its full Claude Code prompt, or re-render all ${programme.films.length} films in this programme from the repository root:</p>
    ${copyBlock(
      'prog-batch-cmd',
      'Batch render command',
      `<pre tabindex="0"><code id="prog-batch-cmd">${esc(batchCmd)}</code></pre>`,
      'Copy programme batch render command',
    )}
  </section>

  <section class="group" style="padding-top:10px">
    <h2 class="group-title">All films in ${esc(programme.title)} <span>${programme.films.length}</span></h2>
    <div class="film-grid" style="margin-top:20px">
      ${programme.films.map(f => card(f, root)).join('\n')}
    </div>
  </section>

  <nav class="browse" aria-label="Other programmes" style="margin-top:36px;border-top:1px solid var(--rule);padding-top:18px">
    <span class="label">Other programmes:</span>
    ${otherProgrammes.map(p => `<a href="${root}programmes/${esc(p.slug)}/">${esc(p.title)}</a>`).join('')}
  </nav>
</main>`;

  return layoutShell({
    title: `${programme.title} · Programme · Motion Almanac`,
    description: programme.description,
    root,
    body,
  });
}

function renderSectionPage(key: Section, items: ShowcaseMeta[]): string {
  const root = '../../';
  const info = publicSections[key];
  const sampleId = items[0]?.id ?? '';

  const body = `
<main id="main-content" class="wrap">
  <nav class="crumb" aria-label="Breadcrumb">
    <a href="${root}">All films</a> <span>/</span>
    <span aria-current="page">${esc(info.title)}</span>
  </nav>
  <header class="page-head">
    <p class="eyebrow">Gallery section · ${items.length} films</p>
    <h1>${esc(info.title)}</h1>
    <p class="lead-blurb">${esc(info.blurb)}</p>
  </header>

  <section class="group-instructions" aria-label="Section instructions">
    <h2>How to work with ${esc(info.title.toLowerCase())}</h2>
    <p>${esc(sectionGuides[key])}</p>
    ${sampleId ? copyBlock(
      'sec-sample-cmd',
      `Example: recreate ${esc(sampleId)} locally`,
      `<pre tabindex="0"><code id="sec-sample-cmd">npm run showcase -- ${esc(sampleId)}</code></pre>`,
      'Copy sample section render command',
    ) : ''}
  </section>

  <div class="catalogue-head" style="border-top:0;padding-top:0;margin-bottom:20px">
    <div class="search"><label for="section-query">Filter ${esc(info.title.toLowerCase())}</label><input id="section-query" type="search" placeholder="Search title, skill or engine"></div>
    <span id="section-matches" class="label" role="status"></span>
  </div>

  <div class="film-grid">
    ${items.map(m => card(m, root)).join('\n')}
  </div>

  <nav class="browse" aria-label="Other sections" style="margin-top:36px;border-top:1px solid var(--rule);padding-top:18px">
    <span class="label">Other sections:</span>
    ${sectionOrder.filter(k => k !== key).map(k => `<a href="${root}sections/${k}/">${esc(publicSections[k].title)}</a>`).join('')}
  </nav>
</main>`;

  return layoutShell({
    title: `${info.title} · Motion Almanac`,
    description: info.blurb,
    root,
    body,
  });
}

// Presenter examples are retained as reproducible toolkit fixtures and excluded from the public exhibition.
const archiveOnly = new Set([
  '03-talking-head-edit', '07-broll', '11-ai-presenter',
  's10-interview-speaker-card', 's11-broll-lower-third', 's12-broll-stat-callout',
]);
const metas = listProjects().filter(id => !archiveOnly.has(id)).map(loadMeta);
const publishedIds = new Set(metas.map(meta => meta.id));
for (const meta of metas) {
  for (const match of meta.commands.join(' ').matchAll(/\.\.\/videos\/([\w-]+)\.mp4\b/g)) {
    if (!publishedIds.has(match[1])) {
      throw new Error(`Public film ${meta.id} uses unpublished footage from ${match[1]}`);
    }
  }
}

const screenings: ResolvedProgramme[] = programmes.map(programme => ({
  title: programme.title,
  description: programme.description,
  slug: programme.title.toLowerCase().replaceAll(' ', '-'),
  films: programme.projects.map(prefix => {
    const match = metas.find(meta => meta.id.startsWith(prefix + '-'));
    if (!match) throw new Error(`Missing screening selection: ${prefix}`);
    return match;
  }),
}));

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(path.join(outDir, 'videos'), { recursive: true });
fs.mkdirSync(path.join(outDir, 'assets'), { recursive: true });

// Shared static assets (cacheable across all 88 pages)
for (const asset of ['gallery.css', 'gallery.js', 'interactive.js']) {
  fs.copyFileSync(path.join(REPO_ROOT, 'site', asset), path.join(outDir, 'assets', asset));
}

for (const meta of metas) {
  for (const ext of ['mp4', 'jpg']) {
    const src = path.join(VIDEOS_DIR, `${meta.id}.${ext}`);
    if (!fs.existsSync(src)) throw new Error(`Missing ${path.relative(REPO_ROOT, src)}; run: npm run showcase -- ${meta.id}`);
    fs.copyFileSync(src, path.join(outDir, 'videos', `${meta.id}.${ext}`));
  }
  if (meta.artifacts.length) {
    const dir = path.join(ARTIFACTS_DIR, meta.id);
    fs.mkdirSync(path.join(outDir, 'artifacts', meta.id), { recursive: true });
    for (const a of meta.artifacts) {
      const name = path.basename(a.path);
      const src = path.join(dir, name);
      if (!fs.existsSync(src)) throw new Error(`Missing ${path.relative(REPO_ROOT, src)}; run: npm run showcase -- ${meta.id}`);
      fs.copyFileSync(src, path.join(outDir, 'artifacts', meta.id, name));
    }
  }
}

// 1. Index page
fs.writeFileSync(path.join(outDir, 'index.html'), renderIndexPage(metas, screenings));

// 2. Dedicated page per film
for (const meta of metas) {
  const sec = sectionOf(meta.id);
  const secFilms = metas.filter(m => sectionOf(m.id) === sec);
  const dir = path.join(outDir, 'films', meta.id);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), renderFilmPage(meta, secFilms, screenings));
}

// 3. Dedicated page per curated programme
for (const programme of screenings) {
  const dir = path.join(outDir, 'programmes', programme.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), renderProgrammePage(programme, screenings));
}

// 4. Dedicated page per gallery section
for (const key of sectionOrder) {
  const items = metas.filter(m => sectionOf(m.id) === key);
  if (!items.length) continue;
  const dir = path.join(outDir, 'sections', key);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), renderSectionPage(key, items));
}

fs.writeFileSync(path.join(outDir, '.nojekyll'), '');
const pageCount = 1 + metas.length + screenings.length + sectionOrder.length;
console.log(`site: ${metas.length} examples, ${pageCount} pages written to ${path.relative(REPO_ROOT, outDir) || '.'}`);
