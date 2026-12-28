const Context = window.AudioContext || window.webkitAudioContext;
const tracks = window.Y4NDRO_TRACKS ?? [];
const tabs = [...document.querySelectorAll('.audio-tab')];
const trackList = document.getElementById('tracks');
const labels = { mix: 'Mix & Master', credits: 'Créditos', beats: 'Beat Tape' };
const categories = { mix: 'mix-master', credits: 'creditos', beats: 'beats' };
const collator = new Intl.Collator('es', { sensitivity: 'base', numeric: true });
const genreKey = genre => genre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();

function makeTrackPlayer(track,row){
 const player=document.createElement('audio');player.hidden=true;player.preload='none';player.src=track.src;player.volume=1;
 const controls=document.createElement('div');controls.className='custom-audio';
 const play=document.createElement('button');play.type='button';play.className='track-play';play.setAttribute('aria-label','Reproducir '+track.title);
 play.addEventListener('click',()=>row.querySelector('.audio-error')?.remove());
 const wave=document.createElement('div');wave.className='wave-wrap';
 const bars=document.createElement('div');bars.className='wave-bars';bars.setAttribute('aria-hidden','true');
 const barNodes=[];for(let i=0;i<64;i++){const bar=document.createElement('i');bar.style.setProperty('--h','22%');bars.append(bar);barNodes.push(bar);}
 const seek=document.createElement('input');seek.type='range';seek.min=0;seek.max=1000;seek.value=0;seek.step=1;seek.className='wave-seek';seek.setAttribute('aria-label','Avanzar o retroceder en '+track.title);
 const times=document.createElement('span');times.className='track-time';times.textContent='0:00 / —';
 wave.append(bars,seek);controls.append(play,wave,times);
 const fmt=t=>Number.isFinite(t)?Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0'):'—';
 let waveformStarted=false;
 function sync(){
  const fraction=Number.isFinite(player.duration)&&player.duration>0?player.currentTime/player.duration:0;
  seek.value=String(Math.round(fraction*1000));barNodes.forEach((bar,i)=>bar.classList.toggle('played',i/64<fraction));
  seek.setAttribute('aria-valuetext',fmt(player.currentTime)+' de '+fmt(player.duration));times.textContent=fmt(player.currentTime)+' / '+fmt(player.duration);
  play.innerHTML=player.paused?'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5v14l12-7z"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 5h4v14H7zm7 0h4v14h-4z"/></svg>';
  play.setAttribute('aria-label',(player.paused?'Reproducir ':'Pausar ')+track.title);
 }
 async function loadWaveform(){
  if(waveformStarted||!Context)return;waveformStarted=true;
  try{const res=await fetch(track.src);if(!res.ok)return;const context=new Context();try{const buffer=await context.decodeAudioData(await res.arrayBuffer());if(!row.isConnected)return;const samples=buffer.getChannelData(0),step=Math.max(1,Math.floor(samples.length/64));let peaks=[];
    for(let i=0;i<64;i++){let peak=0;for(let j=i*step;j<Math.min(samples.length,(i+1)*step);j+=Math.max(1,Math.floor(step/400)))peak=Math.max(peak,Math.abs(samples[j]));peaks.push(peak);}
    const max=Math.max(...peaks,.01);peaks.forEach((p,i)=>barNodes[i].style.setProperty('--h',(12+88*Math.sqrt(p/max))+'%'));
  }finally{context.close().catch(()=>{});}}catch{}
 }
 function error(){if(!row.querySelector('.audio-error')){const p=document.createElement('p');p.className='audio-error';p.setAttribute('role','status');p.textContent='No se pudo reproducir esta pista. Comprueba que el archivo original se pueda abrir como audio.';row.append(p);}sync();}
 play.addEventListener('click',()=>{if(!player.paused){player.pause();return;}document.querySelectorAll('#tracks audio').forEach(other=>{if(other!==player)other.pause();});player.play().catch(failure=>{if(failure.name!=='AbortError')error();});});
 seek.addEventListener('input',()=>{if(Number.isFinite(player.duration)){player.currentTime=Number(seek.value)/1000*player.duration;sync();}});
 player.addEventListener('play',()=>{document.querySelectorAll('#tracks audio').forEach(other=>{if(other!==player)other.pause();});sync();loadWaveform();});
 for(const event of ['pause','timeupdate','loadedmetadata','durationchange','ended'])player.addEventListener(event,sync);
 player.addEventListener('error',error);sync();row.append(player,controls);
}

function showAudio(category) {
  trackList.querySelectorAll('audio').forEach(player => player.pause());
  trackList.replaceChildren();
  const notice = document.getElementById('notice');
  notice.hidden = category !== 'mix';
  if (notice.hidden) notice.open = false;
  document.getElementById('audio-heading').textContent = labels[category].toUpperCase();
  document.getElementById('audio-panel').setAttribute('aria-labelledby', 'audio-' + category);
  const center = document.getElementById('record-center');
  center.innerHTML = category === 'credits' ? 'Y4' : '<svg viewBox="0 0 64 64"><use href="#icon-' + (category === 'beats' ? 'mpc' : 'mixer') + '"/></svg>';

  tabs.forEach(tab => {
    const key = tab.dataset.audio;
    const selected = key === category;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
    tab.querySelector('.audio-count').textContent = String(tracks.filter(track => track.category === categories[key]).length).padStart(2, '0');
  });

  const genres = new Map();
  for (const track of tracks.filter(track => track.category === categories[category])) {
    const key = genreKey(track.genre);
    if (!genres.has(key)) genres.set(key, { label: track.genre, tracks: [] });
    genres.get(key).tracks.push(track);
  }
  const filters = document.getElementById('genre-filters');
  filters.replaceChildren();
  filters.hidden = genres.size < 2;
  if (!genres.size) {
    const empty = document.createElement('p');
    empty.className = 'empty';
    empty.textContent = 'Aún no hay pistas en esta sección.';
    trackList.append(empty);
  }
  [...genres.values()].sort((a,b) => collator.compare(a.label,b.label)).forEach((genre, index) => {
    const group = document.createElement('section');
    group.className = 'genre-block';
    group.id = 'genre-' + category + '-' + index;
    const heading = document.createElement('h3');
    heading.textContent = genre.label;
    group.append(heading);
    const jump = document.createElement('a');
    jump.className = 'genre-filter';
    jump.href = '#' + group.id;
    jump.textContent = genre.label;
    filters.append(jump);

    for (const track of genre.tracks) {
      const row = document.createElement('div');
      row.className = 'track audio-enter';
      const title = document.createElement('div');
      title.className = 'track-name';
      title.textContent = track.title;
      const artist = document.createElement('p');
      artist.className = 'track-artist';
      artist.textContent = track.artist;
      row.append(title, artist);
      makeTrackPlayer(track, row);
      group.append(row);
    }
    trackList.append(group);
    revealOnScroll(group);
  });
}

tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => showAudio(tab.dataset.audio));
  tab.addEventListener('keydown', event => {
    const target = { ArrowRight: (index + 1) % tabs.length, ArrowLeft: (index + tabs.length - 1) % tabs.length, Home: 0, End: tabs.length - 1 }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    showAudio(tabs[target].dataset.audio);
    tabs[target].focus();
  });
});

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const revealObserver = typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.isIntersecting) {
      entry.target.classList.remove('scroll-pending');
      revealObserver.unobserve(entry.target);
    }
  }
}, { threshold: .06 }) : null;

function revealOnScroll(element) {
  if (!reducedMotion.matches && revealObserver) {
    element.classList.add('scroll-pending', 'scroll-reveal');
    revealObserver.observe(element);
  }
}

const ribbonTracks = [...document.querySelectorAll('.ribbon-band .ticker')];
function sizeRibbons() {
  ribbonTracks.forEach((track, index) => {
    const group = track.firstElementChild;
    const width = group.getBoundingClientRect().width;
    if (!width) return;
    const count = Math.ceil(track.parentElement.clientWidth / width) + 2;
    while (track.children.length < count) track.append(group.cloneNode(true));
    track.style.setProperty('--ribbon-distance', width + 'px');
    track.style.setProperty('--ribbon-duration', width / (index ? 20 : 23) + 's');
  });
}
sizeRibbons();
document.fonts?.ready.then(sizeRibbons);
window.addEventListener('resize', sizeRibbons, { passive: true });

const hero = document.querySelector('.hero');
if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  hero.addEventListener('pointermove', event => {
    if (reducedMotion.matches) return;
    const bounds = hero.getBoundingClientRect();
    hero.style.setProperty('--light-x', (event.clientX - bounds.left) + 'px');
    hero.style.setProperty('--light-y', (event.clientY - bounds.top) + 'px');
    hero.classList.add('cursor-lit');
  }, { passive: true });
  hero.addEventListener('pointerleave', () => hero.classList.remove('cursor-lit'));
}

document.querySelectorAll('#trabajos > .section-top, .audio-tabs, #contacto > div').forEach(revealOnScroll);
showAudio('mix');
