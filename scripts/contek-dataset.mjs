// Contek Sambung Kata bulk-database fetch and curation gate.
// Run: node scripts/contek-dataset.mjs <snapshot-dir>   (fetches only when allowed)
//      node scripts/contek-dataset.mjs <snapshot-dir> --offline   (uses saved files)
//
// Contek serves its word database as one JSON array per letter at
// https://contek-sambung-kata.vercel.app/kamus/database/<a-z>.json (documented
// on https://www.contek-sambungkata.web.id/kamus/docsapi/). The provider asks
// that the "creator" attribution be kept. That is an attribution request, not
// a redistribution license: the site says the data comes from KBBI and gives
// no license for the database. Until the product owner records a permission or
// license, the gate below is closed and Contek words are NOT merged.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const dir = process.argv[2] || '.';
const offline = process.argv.includes('--offline');
const BASE = 'https://contek-sambung-kata.vercel.app/kamus/database';
const CREATOR = 'By MizuuDev Tim NepuhSoft';
// Set to a string describing the permission when the owner records one.
// Example: 'Permission from MizuuDev/NepuhSoft dated 2026-12-20 to redistribute'.
const RECORDED_PERMISSION = process.env.CONTEK_PERMISSION || '';
const allowed = Boolean(RECORDED_PERMISSION);

const letters = 'abcdefghijklmnopqrstuvwxyz'.split('');
const files = [];
const fetched = [];
for (const letter of letters) {
  const file = `contek-${letter}.json`;
  const path = `${dir}/${file}`;
  if (!offline && allowed) {
    const response = await fetch(`${BASE}/${letter}.json`, { headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error(`Contek ${letter}.json: HTTP ${response.status}`);
    const body = Buffer.from(await response.arrayBuffer());
    await writeFile(path, body);
    fetched.push({ letter, status: response.status, lastModified: response.headers.get('last-modified'), etag: response.headers.get('etag') });
  }
  const bytes = await readFile(path);
  files.push({ letter, file, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') });
}

// Merge the saved snapshots and apply the same quality rules as the main dataset.
const { latinWord, hyphenated, vowel } = await import('./curation-rules.mjs');
const current = new Set(JSON.parse(await readFile(`${dir}/../current-words.json`, 'utf8')).map(entry => entry.word));
const all = [];
for (const file of files) all.push(...JSON.parse(await readFile(`${dir}/${file.file}`, 'utf8')));
const unique = new Set(all.map(word => word.normalize('NFC').toLowerCase()));
const fresh = [];
const held = [];
for (const word of unique) {
  if (current.has(word)) continue;
  if ((!latinWord.test(word) && !hyphenated.test(word)) || [...word].length < 2 || !vowel.test(word)) { held.push(word); continue; }
  fresh.push(word);
}
console.log(JSON.stringify({
  allowed, permission: RECORDED_PERMISSION || null, fetched,
  files, rawRows: all.length, unique: unique.size, duplicatesWithinContek: all.length - unique.size,
  freshVsDataset: fresh.length, heldFormat: held.length,
  note: allowed ? 'merge enabled by recorded permission' : 'merge blocked: no recorded permission to redistribute the Contek database'
}, null, 1));
