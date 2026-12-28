const categories = {
  'mix-master': 'Mix & Master',
  creditos: 'Créditos',
  beats: 'Beat Tape'
};

const tabs = [...document.querySelectorAll('[data-category]')];
const catalog = document.querySelector('#catalog');
const genreSelect = document.querySelector('#genre');
const genreControl = document.querySelector('#genre-control');
const statusText = document.querySelector('#status');
const notice = document.querySelector('#notice');
const collator = new Intl.Collator('es', { numeric: true, sensitivity: 'base' });
const tracks = window.Y4NDRO_TRACKS ?? [];
let category = 'mix-master';

function trackRow(track) {
  const row = document.createElement('div');
  row.className = 'track';
  const info = document.createElement('div');
  const title = document.createElement('strong');
  title.textContent = track.title;
  const artist = document.createElement('span');
  artist.textContent = track.artist;
  info.append(title, artist);

  const player = document.createElement('audio');
  player.controls = true;
  player.preload = 'none';
  player.src = track.url;
  player.setAttribute('aria-label', track.title + ' — ' + track.artist);
  player.addEventListener('play', () => {
    for (const other of catalog.querySelectorAll('audio')) {
      if (other !== player) other.pause();
    }
  });
  row.append(info, player);
  return row;
}

function renderTracks() {
  for (const player of catalog.querySelectorAll('audio')) player.pause();
  catalog.replaceChildren();

  const matching = tracks.filter(track =>
    track.category === category && (!genreSelect.value || track.genre === genreSelect.value)
  );
  statusText.textContent = matching.length ? '' : 'Aún no hay pistas en esta sección.';
  const groups = Map.groupBy
    ? Map.groupBy(matching, track => track.genre)
    : matching.reduce((result, track) => {
      if (!result.has(track.genre)) result.set(track.genre, []);
      result.get(track.genre).push(track);
      return result;
    }, new Map());

  for (const [genre, items] of [...groups].sort(([a], [b]) => collator.compare(a, b))) {
    const section = document.createElement('section');
    section.className = 'genre-group';
    const heading = document.createElement('h3');
    heading.textContent = genre;
    section.append(heading);
    for (const track of items) section.append(trackRow(track));
    catalog.append(section);
  }
}

function selectCategory(next) {
  category = next;
  for (const button of tabs) {
    button.setAttribute('aria-pressed', String(button.dataset.category === next));
  }
  document.querySelector('#category-title').textContent = categories[next];
  notice.hidden = next !== 'mix-master';
  if (notice.hidden) notice.open = false;

  const genres = [...new Set(tracks.filter(track => track.category === next).map(track => track.genre))];
  genres.sort(collator.compare);
  genreSelect.replaceChildren(new Option('Todos', ''));
  for (const genre of genres) genreSelect.add(new Option(genre, genre));
  genreControl.hidden = genres.length < 2;
  renderTracks();
}

for (const button of tabs) button.addEventListener('click', () => selectCategory(button.dataset.category));
genreSelect.addEventListener('change', renderTracks);
selectCategory(category);
