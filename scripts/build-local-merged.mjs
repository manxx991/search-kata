// Builds the LOCAL merged dataset (app dataset + Contek snapshot) for local use.
// It never touches data/ release files: everything is written under local-data/,
// which is git-ignored. Contek redistribution permission is NOT recorded, so the
// merged output is local-only and must not be published.
//
// Run: node scripts/build-local-merged.mjs [snapshot-dir] [--offline]
//   snapshot-dir  Contek snapshot (default local-data/contek-sambungkata/snapshot-2026-12-12)
//   KATAKATA_SNAPSHOT=<folder>  optional source snapshot folder with en-top-60k.txt
//                              and the Leipzig *-words.txt files, for the same
//                              quality rules as the main build. Without it those
//                              two rules are reported as skipped, never assumed.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve, join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { keyOf, latinWord, hyphenated, vowel, hyphenAccepted } from './curation-rules.mjs';

const root = resolve('.');
const contekDir = resolve(process.argv[2] || 'local-data/contek-sambungkata/snapshot-2026-12-12');
const outDir = resolve('local-data/dataset-merged');
const sourceSnapshot = process.env.KATAKATA_SNAPSHOT ? resolve(process.env.KATAKATA_SNAPSHOT) : null;
const sha = buffer => createHash('sha256').update(buffer).digest('hex');
const readJson = async path => JSON.parse(await readFile(path, 'utf8'));

// 1. Inputs and checksums.
const baseRaw = await readFile(resolve(root, 'data/words.json'));
const baseProvenanceRaw = await readFile(resolve(root, 'data/provenance.json'));
const baseManifestRaw = await readFile(resolve(root, 'data/manifest.json'));
const contekManifestRaw = await readFile(resolve(contekDir, 'manifest.json'));
const contekWordsRaw = await readFile(resolve(contekDir, 'words.json'));
const base = JSON.parse(baseRaw);
const baseProvenance = JSON.parse(baseProvenanceRaw).entries;
const contekManifest = JSON.parse(contekManifestRaw);
const contekWords = JSON.parse(contekWordsRaw);
if (!Array.isArray(contekWords)) throw new Error('Contek snapshot words.json must be an array');
if (contekManifest.redistributionPermission !== 'not recorded') throw new Error('Snapshot permission status changed: review before merging');

// Verify the raw per-letter files against SHA256SUMS when present.
const sums = await readFile(resolve(contekDir, 'SHA256SUMS'), 'utf8');
const checksumResults = [];
for (const line of sums.split('\n')) {
  if (!line.trim()) continue;
  const [expected, file] = line.trim().split(/\s+/);
  const actual = sha(await readFile(resolve(contekDir, file)));
  checksumResults.push({ file, ok: actual === expected });
}
if (!checksumResults.every(item => item.ok)) throw new Error('Contek snapshot checksum mismatch');

// 2. Prose and English evidence, only when the source snapshot is available.
const englishTop = new Set();
const prose = new Map(); // key -> { lower, upper }
if (sourceSnapshot) {
  for (const line of (await readFile(resolve(sourceSnapshot, 'en-top-60k.txt'), 'utf8')).split('\n')) if (line.trim()) englishTop.add(keyOf(line.trim()));
  for (const file of ['leipzig-ind_news_2022_300K-words.txt', 'leipzig-ind_news_2023_100K-words.txt', 'leipzig-ind_news_2023_300K-words.txt', 'leipzig-ind_wikipedia_2021_1M-words.txt']) {
    for (const line of (await readFile(resolve(sourceSnapshot, file), 'utf8')).split('\n')) {
      if (!line.trim()) continue;
      const [, form, count] = line.split('\t');
      if (!form || !count) continue;
      const key = keyOf(form);
      const entry = prose.get(key) || { lower: 0, upper: 0 };
      if (form === key) entry.lower += +count; else entry.upper += +count;
      prose.set(key, entry);
    }
  }
}
const lexicalSources = new Set(['kaikki', 'wordnet']);
const baseByKey = new Map(base.words.map(entry => [entry.word, entry]));
const baseProvenanceByKey = new Map(baseProvenance.map(entry => [entry.word, entry]));
const hasLexicalEntry = key => Boolean(baseProvenanceByKey.get(key)?.sources.some(source => lexicalSources.has(source)));

// 3. Merge. Local words are never dropped; Contek adds provenance or a new entry.
const merged = new Map(); // key -> { sources:Set, contek:boolean, registers, category }
for (const entry of base.words) {
  const provenance = baseProvenanceByKey.get(entry.word) || {};
  merged.set(entry.word, { sources: new Set(entry.sources), contek: false, registers: provenance.registers, category: provenance.category });
}
const held = [];
const seenContek = new Set();
let contekAdded = 0;
for (const raw of contekWords) {
  const key = keyOf(raw);
  seenContek.add(key);
  const existing = merged.get(key);
  if (existing) { existing.sources.add('contek'); existing.contek = true; continue; }
  const parts = key.split('-');
  const isHyphen = hyphenated.test(key);
  if ((!latinWord.test(key) && !isHyphen) || [...key].length < 2) { held.push({ word: key, reason: 'format' }); continue; }
  if (isHyphen && !hyphenAccepted(parts)) { held.push({ word: key, reason: 'hyphen-not-word-parts' }); continue; }
  if (!vowel.test(key) || /^(.)\1+$/.test(key)) { held.push({ word: key, reason: 'abbreviation-without-label' }); continue; }
  if (sourceSnapshot) {
    if (englishTop.has(key) && !hasLexicalEntry(key)) { held.push({ word: key, reason: 'english-top-no-lexical-evidence' }); continue; }
    const evidence = prose.get(key);
    if (evidence && evidence.upper > 0 && evidence.lower === 0) { held.push({ word: key, reason: 'proper-name-capital-only' }); continue; }
  }
  merged.set(key, { sources: new Set(['contek']), contek: true });
  contekAdded++;
}

// 4. Outputs in the app-compatible schema.
const SOURCE_ORDER = ['kaikki', 'shiberu', 'wordnet', 'wordfreq', 'opensubs', 'leipzig', 'contek'];
const keys = [...merged.keys()].sort();
const words = [];
const provenance = [];
for (const key of keys) {
  const entry = merged.get(key);
  const sources = SOURCE_ORDER.filter(name => entry.sources.has(name));
  words.push({ word: key, sources, status: 'approved' });
  provenance.push({
    word: key, sources, support: sources.length, status: 'approved',
    reason: sources.length > 1 ? 'multi-source' : 'single-source',
    ...(entry.contek ? { contekRedistribution: 'not recorded' } : {}),
    ...(entry.registers ? { registers: entry.registers } : {}),
    ...(entry.category ? { category: entry.category } : {})
  });
}
const version = 'local-merged-2026-12-12';
const wordsJson = JSON.stringify({
  schemaVersion: 1, version, kind: 'curated',
  description: 'Gabungan lokal dataset-5 dengan snapshot Contek Sambung Kata. Hanya untuk penggunaan lokal; izin redistribusi Contek belum tercatat.',
  words
}, null, 2) + '\n';
const manifest = {
  schemaVersion: 1, datasetVersion: version, localOnly: true, publication: 'not for public release',
  built: '2026-12-12',
  languageCurationStatus: 'approved entries only (same quality rules as the release build)',
  redistributionStatus: { contek: 'not recorded', note: 'Local merged output. Do not publish or commit.' },
  inputs: {
    base: { file: 'data/words.json', version: base.version, words: base.words.length, sha256: sha(baseRaw),
      provenanceSha256: sha(baseProvenanceRaw), manifestSha256: sha(baseManifestRaw) },
    contek: { folder: contekDir, words: contekWords.length, sha256: sha(contekWordsRaw), manifestSha256: sha(contekManifestRaw),
      creator: contekManifest.creator, source: contekManifest.website, snapshotChecksums: checksumResults.length }
  },
  stats: {
    baseWords: base.words.length, contekRows: contekWords.length, contekUnique: seenContek.size,
    alreadyInBase: [...seenContek].filter(key => baseByKey.has(key)).length,
    contekAdded,
    held: held.length,
    accepted: words.length,
    gzipBytes: gzipSync(Buffer.from(wordsJson), { level: 9 }).length
  },
  rules: [
    'Unicode NFC + Indonesian lowercase key for deduplication; display spelling lowercase.',
    'Local words are never removed. A Contek word already present only adds the contek source.',
    'New Contek words must be Latin single words or word-part hyphenated forms, 2+ letters, with a vowel.',
    'Held: top-60k English words with no local lexical evidence (Kaikki/Wordnet).',
    'Held: words that appear in the prose corpora only with a capital initial (likely proper names).',
    'No frequency cutoff: rare words and derived forms are kept.',
    'API TIDAK responses never remove local words.'
  ],
  heldReasons: held.reduce((out, item) => { out[item.reason] = (out[item.reason] || 0) + 1; return out; }, {}),
  skippedRules: sourceSnapshot ? [] : ['english-top-no-lexical-evidence', 'proper-name-capital-only'],
  attribution: {
    contekCreator: 'By MizuuDev Tim NepuhSoft',
    contekSource: 'https://www.contek-sambungkata.web.id/ (database: https://contek-sambung-kata.vercel.app/kamus/database/)'
  }
};
const attribution = `# Atribusi data gabungan lokal

Versi: ${version}. Dibuat 2026-12-12 oleh scripts/build-local-merged.mjs. Hanya untuk penggunaan lokal, bukan untuk publikasi.

## Sumber

- Dataset aktif proyek (dataset-5): lihat data/ATTRIBUTION.md untuk Kaikki/Wiktionary, Shiberu, Wordnet Bahasa, wordfreq, OpenSubtitles/FrequencyWords, dan Leipzig Corpora Collection. SHA256 data/words.json: ${sha(baseRaw)}.
- Contek Sambung Kata: https://www.contek-sambungkata.web.id/, basis data https://contek-sambung-kata.vercel.app/kamus/database/. Creator yang wajib dipertahankan: By MizuuDev Tim NepuhSoft. Snapshot 2026-12-12, ${contekWords.length} baris unik, SHA256 ${sha(contekWordsRaw)}.

## Status izin

Izin redistribusi basis data Contek belum tercatat. Keluaran gabungan ini disimpan di local-data yang diabaikan Git dan tidak boleh dipublikasikan. Status kurasi bahasa (entri lolos aturan kualitas) berbeda dari status izin redistribusi.

## Kurasi

${manifest.rules.map(rule => `- ${rule}`).join('\n')}

Entri yang ditahan beserta alasannya ada di held-entries.json. Respons TIDAK dari API Contek tidak dipakai untuk menghapus kata lokal.
`;
const heldJson = JSON.stringify({ version, creator: contekManifest.creator, held }, null, 2) + '\n';
const serveScript = `// Local-only server: serves this project with the merged dataset in place of
// data/words.json. Generated by scripts/build-local-merged.mjs; git-ignored.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
const root = ${JSON.stringify(root)};
const merged = ${JSON.stringify(join(outDir, 'words.json'))};
const port = Number(process.env.PORT || 4174);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.md': 'text/markdown; charset=utf-8' };
createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  let path = normalize(join(root, decodeURIComponent(url.pathname)));
  if (!path.startsWith(root)) { res.writeHead(403).end(); return; }
  if (url.pathname === '/data/words.json') path = merged;
  if (url.pathname === '/') path = join(root, 'index.html');
  try {
    const body = await readFile(path);
    res.writeHead(200, { 'Content-Type': types[extname(path)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(body);
  } catch { res.writeHead(404).end('not found'); }
}).listen(port, '127.0.0.1', () => console.log('Merged dataset server: http://127.0.0.1:' + port + '/'));
`;
await mkdir(outDir, { recursive: true });
await writeFile(resolve(outDir, 'words.json'), wordsJson);
await writeFile(resolve(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
await writeFile(resolve(outDir, 'provenance.json'), JSON.stringify({ schemaVersion: 1, datasetVersion: version, entries: provenance }, null, 1) + '\n');
await writeFile(resolve(outDir, 'ATTRIBUTION.md'), attribution);
await writeFile(resolve(outDir, 'held-entries.json'), heldJson);
await writeFile(resolve(outDir, 'serve-merged.mjs'), serveScript);
console.log(JSON.stringify({ version, base: base.words.length, accepted: words.length, added: words.length - base.words.length, held: held.length, heldReasons: manifest.heldReasons, gzip: manifest.stats.gzipBytes, skippedRules: manifest.skippedRules }, null, 1));
