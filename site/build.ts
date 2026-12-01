/**
 * Builds the static GitHub Pages site into `_site/` from the showcase recipes and the
 * committed videos. Nothing on the page is written by hand per example: titles, captions,
 * prompts and commands all come from `showcase/NN-<slug>/showcase.json`.
 *
 * Usage: tsx site/build.ts [outDir]   (default: _site)
 */
import fs from 'node:fs';
import path from 'node:path';
import { ARTIFACTS_DIR, REPO_ROOT, SECTIONS, VIDEOS_DIR, listProjects, loadMeta, sectionOf, type Section, type ShowcaseMeta } from '../showcase/lib.js';

const REPO_URL = 'https://github.com/magnifito/awesome-video-skills';
const outDir = path.resolve(REPO_ROOT, process.argv[2] ?? '_site');

function esc(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function card(meta: ShowcaseMeta): string {
  const { width, height, duration_seconds, audio } = meta.expect;
  const folder = `${REPO_URL}/tree/main/showcase/${meta.id}`;
  return `
  <article class="card" id="${esc(meta.id)}">
    <div class="frame">
      <video aria-label="${esc(meta.title)}" controls ${audio ? '' : 'muted '}playsinline preload="none" poster="videos/${esc(meta.id)}.jpg">
        <source src="videos/${esc(meta.id)}.mp4" type="video/mp4">
      </video>
    </div>
    <div class="body">
      <p class="eyebrow">${esc(meta.type)}</p>
      <h3>${esc(meta.title)}</h3>
      <p class="caption">${esc(meta.caption)}</p>
      <ul class="facts">
        <li><code>${esc(meta.skill)}</code></li>
        <li>engine <code>${esc(meta.engine)}</code></li>
        <li>${width}×${height} · ${duration_seconds} s · ${audio ? 'sound' : 'silent'}</li>
        ${meta.synthetic_footage ? '<li class="note">synthetic footage</li>' : ''}
      </ul>
      <details>
        <summary>Recreate it</summary>
        <p class="label">Prompt for Claude Code</p>
        <blockquote>${esc(meta.prompt).replace(/\n/g, '<br>')}</blockquote>
        <p class="label">Or one command from the repo root</p>
        <pre><code>npm run showcase -- ${esc(meta.id)}</code></pre>
        <p class="label">The steps it runs, from <a href="${folder}">showcase/${esc(meta.id)}/</a></p>
        <pre><code>${meta.commands.map(esc).join('\n')}</code></pre>
      </details>
      ${meta.artifacts.length ? `<p class="label">Behind the clip</p>
      <ul class="artifacts">${meta.artifacts.map(a => `<li><a href="artifacts/${esc(meta.id)}/${esc(path.basename(a.path))}">${esc(a.label)}</a></li>`).join('')}</ul>` : ''}
    </div>
  </article>`;
}

function section(key: Section, items: ShowcaseMeta[]): string {
  if (!items.length) return '';
  return `<section class="group" id="${key}">
  <h2 class="group-title">${esc(SECTIONS[key].title)} <span>${items.length}</span></h2>
  <p class="group-blurb">${esc(SECTIONS[key].blurb)}</p>
  <div class="film-grid">
${items.map(card).join('\n')}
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
  { title: 'Optical play', description: 'Watch surfaces fold, change and slip into register.', projects: ['a17', 'a16', 'a18', 'a01', 'a08', 'a13'] },
  { title: 'Sound in motion', description: 'Compare how attacks, space and silence shape the picture.', projects: ['a19', 'a20', 'a21', 'a07', '08'] },
  { title: 'Invented worlds', description: 'Follow a clue, a gesture or a choice through a constructed scene.', projects: ['a22', 'a23', 'a24', 'a05', 'a11', 'a12'] },
  { title: 'Moth studies', description: 'One motif takes three jobs: museum specimen, radio signal and literary clue.', projects: ['a16', 'a21', 'a22'] },
];

function page(metas: ShowcaseMeta[]): string {
  const screenings = programmes.map(programme => ({
    ...programme,
    films: programme.projects.map(prefix => {
      const match = metas.find(meta => meta.id.startsWith(prefix + '-'));
      if (!match) throw new Error(`Missing screening selection: ${prefix}`);
      return match;
    }),
  }));
  const feature = screenings[0].films[0];
  const featuredProgrammes = screenings.map(({ title, description, films }) => ({
    title, description, slug: title.toLowerCase().replaceAll(' ', '-'), ids: films.map(f => f.id),
    feature: { id: films[0].id, title: films[0].title, type: films[0].type, duration: films[0].expect.duration_seconds },
  }));
  const stylesheet = fs.readFileSync(path.join(REPO_ROOT, 'site/gallery.css'), 'utf8');
  const script = fs.readFileSync(path.join(REPO_ROOT, 'site/gallery.js'), 'utf8');
  return `<!doctype html>
<html lang="en" data-lavish-annotate="off">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Motion index · Magnifito Video Skills</title>
<meta name="description" content="Explore ${metas.length} playable motion studies, with prompts, recipes and downloadable agency assets.">
<style>${stylesheet}</style>
</head>
<body>
<a class="skip" href="#catalogue">Skip to films</a>
<div class="masthead wrap"><a class="wordmark" href="#top">magnifito<span>.</span></a><span>Video skills</span><a class="repo" href="${REPO_URL}">Source code ↗</a></div>
<header id="top" class="wrap">
  <div class="title-row"><h1>Motion index<span>.</span></h1><a href="#catalogue" class="count-link">Browse ${metas.length} films ↓</a></div>
  <div class="screening">
    <div class="screen">
      <video id="screen-film" controls playsinline preload="metadata" poster="videos/${esc(feature.id)}.jpg" aria-label="${esc(feature.title)}" src="videos/${esc(feature.id)}.mp4"></video>
    </div>
    <div class="programme">
      <div class="program-head"><p class="label">Screening room</p><p id="screen-facts" class="label">${esc(feature.type)} · ${feature.expect.duration_seconds} s</p></div>
      <h2 id="screen-title">${esc(feature.title)}</h2>
      <p id="screen-note">${esc(screenings[0].description)}</p>
      <div class="screen-links"><a id="feature-link" href="#${esc(feature.id)}">Film recipe ↗</a><a hidden id="programme-link" href="#catalogue">Explore ${screenings[0].films.length} films ↓</a></div>
      <div class="lineup" hidden aria-label="Screening programmes">
        ${screenings.map((p, i) => `<button type="button" aria-pressed="${i===0}" data-programme="${i}"><span>${esc(p.title)}</span><span aria-hidden="true">↗</span></button>`).join('')}
      </div>
    </div>
  </div>
</header>
<main id="catalogue" class="wrap">
  <div class="catalogue-head"><h2>Film catalogue</h2><div class="search" hidden><label for="gallery-query">Find examples</label><input id="gallery-query" type="search" placeholder="Search title, subject or skill"></div></div>
  <nav class="browse" aria-label="Gallery sections">${(Object.keys(SECTIONS) as Section[]).map(key => `<a href="#${key}">${esc(SECTIONS[key].title)}</a>`).join('')}</nav>
  <div class="tools" hidden><label for="programme-filter">Programme</label><select id="programme-filter"><option value="">All films</option>${screenings.map((p,i)=>`<option value="${i}">${esc(p.title)}</option>`).join('')}</select><span id="matches" role="status"></span><button hidden id="reset" type="button">Clear filters</button></div>
  ${(Object.keys(SECTIONS) as Section[]).map(key => section(key, metas.filter(m => sectionOf(m.id) === key))).join('\n')}
</main>
<footer class="wrap"><div><strong>Magnifito Video Skills</strong><p>Each recipe includes its prompt, render commands and credits.</p></div><div><h2>Install the toolkit</h2><pre><code>/plugin install magnifito-video-skills --marketplace magnifito/awesome-video-skills</code></pre></div></footer>
<script type="application/json" id="programmes">${JSON.stringify(featuredProgrammes).replace(/</g, '\\u003c')}</script>
<script>${script}</script>
</body></html>`;
}

const metas = listProjects().map(loadMeta);
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(path.join(outDir, 'videos'), { recursive: true });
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
fs.writeFileSync(path.join(outDir, 'index.html'), page(metas));
fs.writeFileSync(path.join(outDir, '.nojekyll'), '');
console.log(`site: ${metas.length} examples written to ${path.relative(REPO_ROOT, outDir) || '.'}`);
