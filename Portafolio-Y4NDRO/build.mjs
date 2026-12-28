import { cp, mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';

const categories = ['mix-master', 'creditos', 'beats'];
const audioFormats = new Set(['.mp3', '.m4a', '.ogg', '.wav']);
const tracks = [];
const output = 'public';

async function indexAudio(category, folders = []) {
  const directory = join('audio', category, ...folders);
  const entries = await readdir(directory, { withFileTypes: true }).catch(error => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });

  for (const entry of entries) {
    if (entry.isDirectory()) {
      await indexAudio(category, [...folders, entry.name]);
      continue;
    }
    const extension = extname(entry.name);
    if (!entry.isFile() || !audioFormats.has(extension.toLowerCase())) continue;
    if (folders.length !== 2) {
      throw new Error(`Organiza ${join(directory, entry.name)} como audio/${category}/Género/Artista/Canción.ext`);
    }
    const [genre, artist] = folders;
    tracks.push({
      category,
      genre,
      artist,
      title: entry.name.slice(0, -extension.length),
      url: ['audio', category, ...folders, entry.name].map(encodeURIComponent).join('/')
    });
  }
}

for (const category of categories) await indexAudio(category);
tracks.sort((a, b) => a.title.localeCompare(b.title, 'es', { numeric: true }));
await rm(output, { recursive: true, force: true });
await mkdir(output);
for (const entry of ['index.html', 'styles.css', 'portfolio.js', 'assets', 'audio']) {
  await cp(entry, join(output, entry), { recursive: true });
}
await writeFile(join(output, 'tracks.js'), `window.Y4NDRO_TRACKS = ${JSON.stringify(tracks)};\n`);
console.log(`Portafolio generado. Pistas indexadas: ${tracks.length}`);
