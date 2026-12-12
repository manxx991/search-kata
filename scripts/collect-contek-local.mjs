import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';

const args = process.argv.slice(2);
const flag = name => {
  const index = args.indexOf(name);
  if (index < 0) return null;
  if (!args[index + 1] || args[index + 1].startsWith('--')) throw new Error(`Nilai ${name} diperlukan.`);
  return args[index + 1];
};
const destination = flag('--out');
if (!destination) throw new Error('Gunakan --out <folder-baru> [--from-snapshot <folder>] [--source-report <json>].');
const output = path.resolve(destination);
const snapshot = flag('--from-snapshot');
const sourceReport = flag('--source-report');
const base = 'https://contek-sambung-kata.vercel.app/kamus/database/';
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const oldReport = sourceReport ? JSON.parse((await readFile(sourceReport, 'utf8')).replace(/^\uFEFF/, '')) : null;
const expectedHashes = new Map((oldReport?.files || []).map(item => [item.letter, item.sha256]));
await mkdir(output, { recursive: true });
if ((await readdir(output)).length) throw new Error('Folder keluaran sudah berisi data; pilih folder baru.');
await mkdir(path.join(output, 'raw'));
const files = [];
const all = [];
for (const letter of 'abcdefghijklmnopqrstuvwxyz') {
  const url = new URL(`${letter}.json`, base).href;
  let body, observation;
  if (snapshot) {
    const original = path.resolve(snapshot, `contek-${letter}.json`);
    body = await readFile(original);
    if (oldReport && expectedHashes.get(letter) !== sha256(body)) throw new Error(`Checksum sumber tidak cocok untuk ${letter}.`);
    observation = { mode: 'reused-local-snapshot', localSource: original, sourceReportVerified: Boolean(oldReport) };
  } else {
    const response = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(30000) });
    if (!response.ok) throw new Error(`Gagal ${letter}: HTTP ${response.status}.`);
    if (!(response.headers.get('content-type') || '').includes('application/json')) throw new Error(`Konten ${letter} bukan JSON.`);
    body = Buffer.from(await response.arrayBuffer());
    observation = { mode: 'public-http-get', status: response.status, finalUrl: response.url,
      contentType: response.headers.get('content-type'), etag: response.headers.get('etag'),
      lastModified: response.headers.get('last-modified'), retrievedAt: new Date().toISOString() };
  }
  const parsed = JSON.parse(body.toString('utf8').replace(/^\uFEFF/, ''));
  const words = Array.isArray(parsed) ? parsed : parsed?.kata;
  if (!Array.isArray(words) || words.some(word => typeof word !== 'string' || !word.trim())) throw new Error(`Format ${letter} tidak dikenali.`);
  const file = `raw/${letter}.json`;
  await writeFile(path.join(output, file), body);
  all.push(...words);
  files.push({ letter, file, sourceUrl: url, rows: words.length, bytes: body.length, sha256: sha256(body), ...observation });
}

const collator = new Intl.Collator('id');
const words = [...new Set(all)].sort((a, b) => collator.compare(a, b) || (a < b ? -1 : a > b ? 1 : 0));
const combined = Buffer.from(JSON.stringify(words, null, 2) + '\n');
await writeFile(path.join(output, 'words.json'), combined);
if (words.every(word => !/[\r\n]/.test(word))) await writeFile(path.join(output, 'words.txt'), words.join('\n') + '\n');
const manifest = {
  schemaVersion: 1, provider: 'Contek Sambung Kata', creator: 'By MizuuDev Tim NepuhSoft',
  website: 'https://www.contek-sambungkata.web.id/',
  documentation: 'https://www.contek-sambungkata.web.id/kamus/docsapi/',
  assembledAt: new Date().toISOString(), mode: snapshot ? 'reused-local-snapshot' : 'public-http-get',
  purpose: 'local-reference-snapshot', redistributionPermission: 'not recorded',
  sourceReport: sourceReport ? path.resolve(sourceReport) : null,
  files, rawRows: all.length, uniqueWords: words.length, exactDuplicates: all.length - words.length,
  normalization: 'Original strings preserved; exact-string deduplication and Indonesian collation for combined file.',
  combined: { file: 'words.json', format: 'JSON array of strings', bytes: combined.length, sha256: sha256(combined) }
};
await writeFile(path.join(output, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
await writeFile(path.join(output, 'README.txt'), [
  'Contek Sambung Kata - snapshot A sampai Z',
  'Creator: By MizuuDev Tim NepuhSoft',
  `Sumber: ${base}{a-z}.json`,
  'Dokumentasi: https://www.contek-sambungkata.web.id/kamus/docsapi/',
  `26 berkas sumber; ${all.length} baris; ${words.length} kata unik.`,
  snapshot ? `Disalin dari snapshot lokal: ${path.resolve(snapshot)}; bukan unduhan baru.` : 'Diambil dari berkas JSON publik.',
  'raw/: berkas asli tanpa perubahan byte. words.json: gabungan array string. words.txt: satu entri per baris.',
  'manifest.json: jumlah, URL sumber, checksum, dan cara memperoleh berkas.',
  'Snapshot untuk referensi lokal. Izin redistribusi belum tercatat; bukan bagian dataset publik aplikasi.',
  'Dataset aktif, penyimpanan penanda pemain, dan status deployment tidak diubah.',
  ''
].join('\n'));
const checksumFiles = [...files.map(item => item.file), 'words.json', 'manifest.json', 'README.txt'];
if ((await readdir(output)).includes('words.txt')) checksumFiles.push('words.txt');
const sums = [];
for (const file of checksumFiles) sums.push(`${sha256(await readFile(path.join(output, file)))}  ${file}`);
await writeFile(path.join(output, 'SHA256SUMS'), sums.join('\n') + '\n');
console.log(JSON.stringify({ folder: output, sourceFiles: files.length, rawRows: all.length, uniqueWords: words.length, combinedBytes: combined.length, mode: manifest.mode }, null, 2));
