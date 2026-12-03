// Shared interactive controls for film, programme, section, and index pages:
// - Accessible Copy buttons using Invoker Commands (command="--copy" commandfor="<id>")
//   with a click fallback when CommandEvent is not supported.
// - Playback speed and loop toggles on film detail pages.
// - Programme playlist switching on programme pages.

const timers = new WeakMap();
let lastMessage = '';

function report(button, ok) {
  const tip = button.nextElementSibling;
  clearTimeout(timers.get(button));
  button.removeAttribute('data-copied');
  button.removeAttribute('data-failed');
  let message = ok ? 'Copied' : 'Copy failed';
  if (message === lastMessage) message += '\u00A0';
  lastMessage = message;
  if (tip) tip.textContent = '';
  void button.offsetWidth;
  button.setAttribute(ok ? 'data-copied' : 'data-failed', '');
  if (tip) requestAnimationFrame(() => { tip.textContent = message; });
  timers.set(button, setTimeout(() => {
    button.removeAttribute('data-copied');
    button.removeAttribute('data-failed');
    if (tip) tip.textContent = '';
  }, 2000));
}

async function copyTarget(button, target) {
  const text = target.matches('input, textarea') ? target.value : target.innerText.trim();
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    report(button, true);
  } catch {
    report(button, false);
  }
}

if ('CommandEvent' in window) {
  document.addEventListener('command', event => {
    if (event.command === '--copy' && event.source && event.target) {
      copyTarget(event.source, event.target);
    }
  }, true);
} else {
  document.addEventListener('click', event => {
    if (event.defaultPrevented) return;
    const button = event.target.closest('button[command="--copy"]');
    if (!button) return;
    const target = document.getElementById(button.getAttribute('commandfor') || '');
    if (target) copyTarget(button, target);
  });
}

// Film detail page: playback rate & loop controls
const detailVideo = document.getElementById('detail-video');
if (detailVideo) {
  const rateButtons = [...document.querySelectorAll('[data-rate]')];
  for (const btn of rateButtons) {
    btn.addEventListener('click', () => {
      const rate = Number(btn.dataset.rate);
      if (!Number.isFinite(rate)) return;
      detailVideo.playbackRate = rate;
      rateButtons.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    });
  }
  const loopBtn = document.getElementById('toggle-loop');
  if (loopBtn) {
    loopBtn.addEventListener('click', () => {
      detailVideo.loop = !detailVideo.loop;
      loopBtn.setAttribute('aria-pressed', String(detailVideo.loop));
      loopBtn.textContent = detailVideo.loop ? 'Loop: On' : 'Loop: Off';
    });
  }
}

// Programme detail page: interactive playlist switcher
const playlistVideo = document.getElementById('playlist-video');
if (playlistVideo) {
  const items = [...document.querySelectorAll('[data-play-id]')];
  const titleEl = document.getElementById('playlist-title');
  const factsEl = document.getElementById('playlist-facts');
  const linkEl = document.getElementById('playlist-open');
  for (const btn of items) {
    btn.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const id = btn.dataset.playId;
      const title = btn.dataset.playTitle || '';
      const facts = btn.dataset.playFacts || '';
      const href = btn.dataset.playHref || '#';
      const base = btn.dataset.mediaBase || '../../videos/';
      playlistVideo.pause();
      playlistVideo.poster = base + id + '.jpg';
      playlistVideo.src = base + id + '.mp4';
      playlistVideo.setAttribute('aria-label', title);
      if (titleEl) titleEl.textContent = title;
      if (factsEl) factsEl.textContent = facts;
      if (linkEl) linkEl.href = href;
      items.forEach(o => o.setAttribute('aria-current', String(o === btn)));
    });
  }
}

// Section page: in-group live search filter
const sectionSearch = document.getElementById('section-query');
if (sectionSearch) {
  const cards = [...document.querySelectorAll('.film-grid article.card')].map(card => ({
    card,
    text: ['h3', '.eyebrow', '.caption', '.facts'].map(sel => card.querySelector(sel)?.textContent || '').join(' ').toLowerCase(),
  }));
  const statusEl = document.getElementById('section-matches');
  sectionSearch.addEventListener('input', () => {
    const words = sectionSearch.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    let visible = 0;
    for (const { card, text } of cards) {
      const hide = words.length > 0 && !words.every(w => text.includes(w));
      card.hidden = hide;
      if (hide) card.querySelector('video')?.pause();
      else visible++;
    }
    if (statusEl) statusEl.textContent = words.length ? `${visible} of ${cards.length} shown` : '';
  });
}
