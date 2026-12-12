// Self-check for data/words.json against data/manifest.json and the curation rules.
// Run: node scripts/check-dataset.mjs
// Set KATAKATA_SNAPSHOT to the snapshot folder to also verify source checksums.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { keyOf, latinWord, hyphenated, hyphenAccepted } from './curation-rules.mjs';

const root = new URL('..', import.meta.url);
const words = JSON.parse(readFileSync(new URL('data/words.json', root), 'utf8'));
const manifest = JSON.parse(readFileSync(new URL('data/manifest.json', root), 'utf8'));
const provenance = JSON.parse(readFileSync(new URL('data/provenance.json', root), 'utf8'));
const failures = [];
const check = (ok, label) => { console.log(`${ok ? 'PASS' : 'FAIL'}: ${label}`); if (!ok) failures.push(label); };

const keys = words.words.map(entry => entry.word);
const gzip = gzipSync(readFileSync(new URL('data/words.json', root))).length;
check(words.version === manifest.datasetVersion, `dataset version matches manifest (${words.version})`);
check(words.words.length === manifest.stats.accepted, `word count matches manifest (${words.words.length})`);
check(new Set(keys).size === keys.length, 'no duplicate words');
check(keys.every(key => key === keyOf(key)), 'every word is NFC lowercase');
check(keys.every(key => latinWord.test(key) || hyphenated.test(key)), 'Latin letters only (hyphen only for hyphenated forms)');
check(keys.every(key => !key.includes('-') || hyphenAccepted(key.split('-'))), 'hyphenated entries are word-part sequences');
check(words.words.every(entry => entry.sources.length >= 1), 'every word has at least one source');
check(words.words.every(entry => entry.sources.every(source => manifest.sources.some(item => item.id === source))), 'every source id is a manifest source');
check(words.words.every(entry => entry.status === 'approved'), 'every entry is approved');
check(keys.every((key, i) => i === 0 || keys[i - 1] < key), 'sorted by code point (alphabetical)');
check(provenance.entries.length === words.words.length, 'provenance covers every word');
check(provenance.entries.every((entry, i) => entry.word === keys[i]), 'provenance is aligned with words');
check(provenance.entries.every(entry => entry.support === entry.sources.length), 'support equals source count');
check(gzip < 2 * 1024 * 1024, `gzip under 2 MiB (${gzip} bytes)`);

// Regression: English-lookalike words that are real Indonesian or loanwords stay.
const englishTop = new Set();
const snapshotDir = process.env.KATAKATA_SNAPSHOT;
if (snapshotDir) for (const line of readFileSync(`${snapshotDir}/en-top-60k.txt`, 'utf8').split('\n')) if (line.trim()) englishTop.add(line.trim());
else console.log('SKIP: English-list regression (set KATAKATA_SNAPSHOT to the snapshot folder)');
const en = englishTop;
const keySet = new Set(keys);
const protectedWords = ['air', 'ban', 'jam', 'main', 'bank', 'film', 'radio', 'internet', 'kaki', 'mata', 'sama', 'bisa', 'orang', 'tahu', 'lima', 'dua', 'hari', 'baru', 'lama', 'apa', 'saya', 'kita', 'anda', 'kami', 'dia', 'ibu', 'anak', 'gigi', 'babi', 'kota', 'jalan', 'guru', 'pena', 'bunga', 'nasi', 'teh', 'roti'];
check(protectedWords.every(word => keySet.has(word)), `Indonesian/loanword lookalikes kept (${protectedWords.filter(word => keySet.has(word)).length}/${protectedWords.length})`);
// Regression: English function words with no dictionary entry are gone.
for (const word of ['the', 'you', 'what', 'have', 'will', 'from', 'they']) check(!keySet.has(word), `English function word held (${word})`);
if (en.size) {
  // Every word still in the English list must have a lexical source.
  const lexical = new Set(['kaikki', 'wordnet']);
  check(provenance.entries.every(entry => !en.has(entry.word) || entry.sources.some(source => lexical.has(source))), 'every English-listed word has a lexical source');
}
// Sastrawi is excluded: no entry may claim it.
check(provenance.entries.every(entry => !entry.sources.includes('sastrawi')), 'no entry from the excluded Sastrawi source');

// Every entry must be reproducible by the build: no entry outside the snapshot sources.
if (snapshotDir) {
  for (const source of manifest.sources) {
    for (const file of source.files) {
      const bytes = readFileSync(`${snapshotDir}/${file.file}`);
      check(createHash('sha256').update(bytes).digest('hex') === file.sha256, `snapshot checksum ${file.file}`);
    }
  }
} else {
  console.log('SKIP: snapshot checksums (set KATAKATA_SNAPSHOT to the snapshot folder)');
}

if (failures.length) { console.error(`${failures.length} check(s) failed`); process.exit(1); }
console.log('all checks passed');
