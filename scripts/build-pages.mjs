// Builds the GitHub Pages staging folder with an explicit allowlist of files.
// Run: node scripts/build-pages.mjs [output-folder]   (default: .pages-dist)
//
// Only the static app, its vendor libraries, the RELEASE dataset and the
// attribution files are copied. local-data/, Contek snapshots and local merged
// datasets are never included. The build fails if the staged dataset is not the
// release dataset or if any staged file mentions the excluded sources.
import { readFile, writeFile, mkdir, rm, cp } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { gzipSync } from 'node:zlib';

const output = resolve(process.argv[2] || '.pages-dist');
const root = resolve('.');
const sha = buffer => createHash('sha256').update(buffer).digest('hex');

const allowed = [
  'index.html', 'styles.css', 'app.js',
  'vendor/gsap/gsap.min.js', 'vendor/motion/motion.js', 'vendor/lenis/lenis.min.js', 'vendor/lenis/lenis.css',
  'vendor/motion/LICENSE.md', 'vendor/lenis/LICENSE', 'vendor/manifest.json',
  'data/words.json', 'data/ATTRIBUTION.md', 'data/manifest.json',
  'THIRD_PARTY.md'
];
if (!existsSync(join(root, 'vendor/gsap/gsap.min.js'))) throw new Error('vendor/gsap/gsap.min.js missing');

await rm(output, { recursive: true, force: true });
const staged = [];
for (const file of allowed) {
  const target = join(output, file);
  await mkdir(dirname(target), { recursive: true });
  await cp(join(root, file), target);
  staged.push(file);
}

// Gate 1: the staged dataset must be the release dataset, byte for byte.
const stagedWords = await readFile(join(output, 'data/words.json'));
const releaseWords = await readFile(join(root, 'data/words.json'));
if (sha(stagedWords) !== sha(releaseWords)) throw new Error('Staged dataset is not the release dataset');
const dataset = JSON.parse(stagedWords);
const manifest = JSON.parse(await readFile(join(root, 'data/manifest.json'), 'utf8'));
if (dataset.version !== manifest.datasetVersion) throw new Error('Dataset version does not match the manifest');
if (dataset.words.length !== manifest.stats.accepted) throw new Error('Dataset count does not match the manifest');
if (dataset.words.some(entry => entry.sources.includes('contek'))) throw new Error('Dataset contains Contek contributions');
const gzip = gzipSync(stagedWords, { level: 9 }).length;
if (gzip >= 2 * 1024 * 1024) throw new Error(`Dataset gzip exceeds 2 MiB (${gzip})`);

// Gate 2: no staged file may carry local data or the excluded Contek merge.
for (const file of staged) {
  const text = await readFile(join(output, file), 'utf8');
  if (/local-merged|dataset-merged/.test(text)) throw new Error(`Excluded local dataset referenced in ${file}`);
}
if (existsSync(join(output, 'local-data'))) throw new Error('local-data leaked into the staging folder');

const report = {
  output, files: staged.length, dataset: { version: dataset.version, words: dataset.words.length, sha256: sha(stagedWords), gzipBytes: gzip },
  manifest: { datasetVersion: manifest.datasetVersion, accepted: manifest.stats.accepted }
};
await writeFile(join(output, 'STAGING.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report));
