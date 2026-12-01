const programmes = JSON.parse(document.getElementById('programmes').textContent);
const search = document.querySelector('.search');
const query = search.querySelector('input');
const filter = document.querySelector('#programme-filter');
const reset = document.querySelector('#reset');
const groups = [...document.querySelectorAll('section.group')];
const entries = groups.map(group => [...group.querySelectorAll('article')].map(card => {
  const fields = ['h3', '.eyebrow', '.caption', '.facts', 'blockquote'];
  return { card, text: fields.map(selector => card.querySelector(selector).textContent).join(' ').toLowerCase() };
}));

function filterGallery() {
  const words = query.value.toLowerCase().trim().split(/\s+/);
  const selected = filter.value === '' ? null : programmes[Number(filter.value)];
  let total = 0;
  groups.forEach((group, i) => {
    let visible = 0;
    for (const { card, text } of entries[i]) {
      card.hidden = !words.every(word => text.includes(word)) || (selected && !selected.ids.includes(card.id));
      if (card.hidden) card.querySelector('video').pause();
      else visible++;
    }
    total += visible;
    group.hidden = visible === 0;
    group.querySelector('.group-title span').textContent = visible;
    document.querySelector('.browse a[href="#' + group.id + '"]').hidden = group.hidden;
  });
  reset.hidden = !query.value && !selected;
  document.querySelector('#matches').textContent = reset.hidden ? '' : total + (total === 1 ? ' example' : ' examples');
}

const player = document.getElementById('screen-film');
const buttons = [...document.querySelectorAll('[data-programme]')];
const programmeLink = document.getElementById('programme-link');
let featuredProgramme = 0;
for (const [i, button] of buttons.entries()) {
  button.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const { feature, description } = programmes[i];
    featuredProgramme = i;
    programmeLink.textContent = 'Explore ' + programmes[i].ids.length + ' films ↓';
    programmeLink.href = '?programme=' + programmes[i].slug + '#catalogue';
    player.pause();
    player.poster = 'videos/' + feature.id + '.jpg';
    player.src = 'videos/' + feature.id + '.mp4';
    player.setAttribute('aria-label', feature.title);
    document.getElementById('screen-title').textContent = feature.title;
    document.getElementById('screen-note').textContent = description;
    document.getElementById('screen-facts').textContent = feature.type + ' · ' + feature.duration + ' s';
    document.getElementById('feature-link').href = '#' + feature.id;
    buttons.forEach(other => other.setAttribute('aria-current', String(other === button)));
  });
}
programmeLink.href = '?programme=' + programmes[0].slug + '#catalogue';
function updateProgrammeUrl() {
  const url = new URL(location.href);
  if (filter.value === '') url.searchParams.delete('programme');
  else url.searchParams.set('programme', programmes[Number(filter.value)].slug);
  if (url.href !== location.href) history.replaceState(null, '', url.href);
}
programmeLink.addEventListener('click', event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  filter.value = String(featuredProgramme);
  query.value = '';
  filterGallery();
  updateProgrammeUrl();
  location.hash = 'catalogue';
  document.getElementById('catalogue').scrollIntoView();
});
function revealFilm(event) {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  filter.value = '';
  query.value = '';
  filterGallery();
  updateProgrammeUrl();
  if (event.currentTarget.id === 'feature-link') {
    document.querySelector(event.currentTarget.hash + ' details').open = true;
  }
}
document.querySelectorAll('.cover-link,#feature-link').forEach(link => link.addEventListener('click', revealFilm));
query.addEventListener('input', filterGallery);
filter.addEventListener('change', () => { filterGallery(); updateProgrammeUrl(); });
reset.addEventListener('click', () => {
  query.value = '';
  filter.value = '';
  filterGallery();
  updateProgrammeUrl();
  query.focus();
});
const initialProgramme = programmes.findIndex(p => p.slug === new URL(location.href).searchParams.get('programme'));
if (initialProgramme >= 0) {
  buttons[initialProgramme].click();
  filter.value = String(initialProgramme);
  filterGallery();
}
document.querySelectorAll('.lineup,.search,.tools,#programme-link').forEach(element => { element.hidden = false; });
