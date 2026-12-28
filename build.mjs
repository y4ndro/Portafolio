import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { extname, join } from 'node:path';

const categories = ['mix-master', 'creditos', 'beats'];
const audioFormats = new Set(['.mp3', '.m4a', '.ogg', '.wav']);
const tracks = [];
const mediaFiles = [];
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
    const stem = entry.name.slice(0, -extension.length);
    let [genre = 'Sin género', artist = 'Artista no indicado'] = folders;
    let title = stem;

    // Also accept filenames such as "Mix-Master : Reggaeton : La obsesión : Lady Hoy.mp3".
    if (folders.length < 2) {
      const parts = stem.split(/[:：]/).map(part => part.trim());
      if (/^(mix[ &-]*master|cr[eé]ditos|beats?|beat tape)$/i.test(parts[0])) {
        parts.shift();
      }
      if (folders.length === 0 && parts.length >= 3 && parts.every(Boolean)) {
        genre = parts.shift();
        artist = parts.pop();
        title = parts.join(': ');
      } else if (folders.length === 1 && parts.length >= 2 && parts.every(Boolean)) {
        artist = parts.pop();
        title = parts.join(': ');
      }
    }
    const source = join(directory, entry.name);
    const bytes = await readFile(source);
    if (!bytes.length || bytes.subarray(0, 42).toString().startsWith('version https://git-lfs.github.com/spec/v1')) {
      console.warn('Pista omitida: sube el archivo de audio completo para ' + source);
      continue;
    }
    const fingerprint = createHash('sha256').update(bytes).digest('hex').slice(0, 16);
    const publicName = category + '-' + fingerprint + extension.toLowerCase();
    mediaFiles.push({ source, publicName });
    tracks.push({
      category,
      genre,
      artist,
      title,
      src: 'media/' + publicName
    });
  }
}

for (const category of categories) await indexAudio(category);
tracks.sort((a, b) => a.title.localeCompare(b.title, 'es', { numeric: true }));
await rm(output, { recursive: true, force: true });
await mkdir(output);
for (const entry of ['index.html', 'styles.css', 'portfolio.js', 'assets']) {
  await cp(entry, join(output, entry), { recursive: true });
}
await mkdir(join(output, 'media'));
for (const file of mediaFiles) {
  await cp(file.source, join(output, 'media', file.publicName));
}
await writeFile(join(output, 'tracks.js'), `window.Y4NDRO_TRACKS = ${JSON.stringify(tracks)};\n`);
console.log(`Portafolio generado. Pistas indexadas: ${tracks.length}`);
