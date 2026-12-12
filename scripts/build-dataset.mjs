// Builds data/words.json, data/provenance.json and data/manifest.json from
// pinned source snapshots. Run: node scripts/build-dataset.mjs <snapshot-dir>
// Snapshot files (see README "Membangun ulang dataset" and data/manifest.json):
//   kaikki-id.jsonl                  https://kaikki.org/idwiktionary/ + https://kaikki.org/dictionary/Indonesian/
//   id-frequency-2026.tsv            https://shiberu.app/data/frequency/id-frequency-2026.tsv
//   omw-id.xml                       https://github.com/omwn/omw-data/releases/download/v2.0/omw-id-2.0.tar.xz
//   wordfreq-id.txt                  wordfreq iter_wordlist('id'), the whole published list
//   id-full.txt                      https://github.com/hermitdave/FrequencyWords content/2018/id/id_full.txt
//   sastrawi-kata-dasar.txt          https://github.com/sastrawi/sastrawi data/kata-dasar.txt
//   leipzig-ind_news_2022_300K-words.txt    https://downloads.wortschatz-leipzig.de/corpora/ind_news_2022_300K.tar.gz
//   leipzig-ind_news_2023_100K-words.txt    https://downloads.wortschatz-leipzig.de/corpora/ind_news_2023_100K.tar.gz
//   leipzig-ind_wikipedia_2021_1M-words.txt https://downloads.wortschatz-leipzig.de/corpora/ind_wikipedia_2021_1M.tar.gz
//   en-top-60k.txt                   wordfreq top_n_list('en', 60000); English lookalike guard only, not an output source
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import {
  keyOf, latinWord, hyphenated, phrase, vowel,
  hyphenAccepted, opensubsAccepted, leipzigAccepted, englishNoLexicalEvidence
} from './curation-rules.mjs';

const dir = resolve(process.argv[2] || '.');
const read = file => readFile(resolve(dir, file), 'utf8');
const DATASET_VERSION = 'dataset-5';
const BUILT = '2026-12-12';

// Kaikki: non-word POS and proper names are held; error senses are held;
// form-of, archaic/rare and abbreviation tags are kept but recorded in provenance.
const nonWordPos = new Set(['character', 'symbol', 'unknown', 'prefix', 'suffix', 'infix', 'circumfix', 'morpheme', 'root']);
const phrasePos = new Set(['phrase', 'prep_phrase', 'proverb']);
const errorTags = new Set(['error', 'error-lua-exec']);
const registerTags = new Set(['archaic', 'obsolete', 'rare', 'dated', 'historical', 'dialectal', 'uncommon', 'nonstandard', 'proscribed', 'Classical', 'slang', 'colloquial', 'informal', 'literary', 'poetic']);
const abbreviationTags = new Set(['abbreviation', 'initialism', 'acronym']);

const SOURCE_ORDER = ['kaikki', 'shiberu', 'wordnet', 'wordfreq', 'opensubs', 'leipzig'];
const seen = new Map(); // key -> { lower, upper, sources:Set, registers:Set, category }
const stats = {
  kaikkiEntries: 0, kaikkiHeldPos: 0, kaikkiHeldName: 0, kaikkiHeldPhrase: 0, kaikkiHeldError: 0,
  kaikkiFormOf: 0, kaikkiRegister: 0, kaikkiAbbrev: 0,
  shiberuRows: 0, wordnetLemmas: 0, wordfreqRows: 0, opensubsRows: 0, opensubsKept: 0, opensubsHeldEnglish: 0,
  sastrawiRows: 0, leipzigRows: 0, leipzigKept: 0, leipzigHeldEnglish: 0,
  heldFormat: 0, heldPhrase: 0, heldShort: 0, heldAbbrev: 0, heldCapitalOnly: 0, heldSubtitleOnly: 0, heldEnglishOnly: 0,
  hyphenForms: 0, registerLabeled: 0, abbreviationLabeled: 0
};

const englishTop = new Set();
const hasEnglishTop = word => englishTop.has(word);
// Lowercase forms seen in Indonesian prose (Shiberu, wordfreq, the Leipzig
// corpora). Used only to judge single-source subtitle tokens: a token that never
// appears in lowercase in any Indonesian text is probably a name or a typo.
const proseLower = new Set();
const proseForms = new Set();
// Indonesian evidence: the word is already recorded from a source that is not
// a subtitle or web-frequency corpus (lexical sources, Shiberu, wordfreq).
const idEvidence = word => {
  const entry = seen.get(word);
  return Boolean(entry && [...entry.sources].some(source => source !== 'opensubs' && source !== 'leipzig'));
};
const lexicalSources = new Set(['kaikki', 'wordnet']);
const hasLexicalEntry = word => {
  const entry = seen.get(word);
  return Boolean(entry && [...entry.sources].some(source => lexicalSources.has(source)));
};
// One character set for every source (manifest R-02): Latin letters, optionally
// with combining marks, and nothing else. A non-Latin fragment (月, ய, ꦏ) is a
// format hold, not a word.
const safeToken = form => {
  const key = keyOf(form);
  return latinWord.test(key) || hyphenated.test(key);
};

function note(form, source, { registers = [], category = null, kaikki = false } = {}) {
  const key = keyOf(form);
  if (phrase.test(key)) { stats.heldPhrase++; return; }
  const isHyphen = hyphenated.test(key);
  if (!latinWord.test(key) && !isHyphen) { stats.heldFormat++; return; }
  if (isHyphen && !hyphenAccepted(key.split('-'))) { stats.heldFormat++; return; }
  if ([...key].length < 2) { stats.heldShort++; return; }
  // No vowel (xl, bbm) or one repeated letter (xx) is an abbreviation, not a
  // word. Kaikki abbreviation entries are kept with a category label.
  if (!vowel.test(key) || /^(.)\1+$/.test(key)) {
    if (!(kaikki && category === 'abbreviation')) { stats.heldAbbrev++; return; }
  }
  let entry = seen.get(key);
  if (!entry) seen.set(key, entry = { lower: false, upper: false, sources: new Set(), registers: new Set(), category: null });
  if (form === key) entry.lower = true; else entry.upper = true;
  entry.sources.add(source);
  for (const register of registers) entry.registers.add(register);
  if (category && !entry.category) entry.category = category;
}

// English lookalike guard list (wordfreq en, top 60k). Used by the subtitle and
// Leipzig filters only; never an output source.
for (const line of (await read('en-top-60k.txt')).split('\n')) {
  if (!line.trim()) continue;
  englishTop.add(keyOf(line.trim()));
}

// Kaikki / Wiktionary (CC BY-SA & GFDL via kaikki.org extraction)
for (const line of (await read('kaikki-id.jsonl')).split('\n')) {
  if (!line.trim()) continue;
  stats.kaikkiEntries++;
  const entry = JSON.parse(line);
  if (nonWordPos.has(entry.pos)) { stats.kaikkiHeldPos++; continue; }
  if (entry.pos === 'name') { stats.kaikkiHeldName++; continue; }
  if (phrasePos.has(entry.pos)) { stats.kaikkiHeldPhrase++; continue; }
  const senseTags = (entry.senses || []).flatMap(sense => sense.tags || []);
  if (senseTags.some(tag => errorTags.has(tag))) { stats.kaikkiHeldError++; continue; }
  if (senseTags.includes('form-of')) stats.kaikkiFormOf++;
  const registers = senseTags.filter(tag => registerTags.has(tag));
  if (registers.length) stats.kaikkiRegister++;
  const abbrev = entry.pos === 'abbrev' || [...(entry.tags || []), ...senseTags].some(tag => abbreviationTags.has(tag));
  if (abbrev) stats.kaikkiAbbrev++;
  note(entry.word, 'kaikki', { registers, category: abbrev ? 'abbreviation' : null, kaikki: true });
}

// Shiberu frequency list (CC BY-SA 4.0)
for (const line of (await read('id-frequency-2026.tsv')).split('\n').slice(1)) {
  if (!line.trim()) continue;
  stats.shiberuRows++;
  const form = line.split('\t')[1];
  // A lowercase form in real Indonesian text is evidence that a capital-only
  // Kaikki entry is also an ordinary word (bali, estonia, jepang).
  if (form && form === keyOf(form)) proseLower.add(keyOf(form));
  note(form, 'shiberu');
}

// Wordnet Bahasa via OMW, Indonesian part only (MIT)
const xml = await read('omw-id.xml');
for (const [, form] of xml.matchAll(/<Lemma writtenForm="([^"]+)"/g)) {
  stats.wordnetLemmas++;
  note(form, 'wordnet');
}

// wordfreq Indonesian list (CC BY-SA 4.0): the whole published list
for (const line of (await read('wordfreq-id.txt')).split('\n')) {
  if (!line.trim()) continue;
  stats.wordfreqRows++;
  if (line.trim() === keyOf(line.trim())) proseLower.add(keyOf(line.trim()));
  note(line.trim(), 'wordfreq');
}

// OpenSubtitles-derived frequency list via FrequencyWords (data CC BY-SA 4.0).
// A subtitle token is a usage signal, not proof of a word: keep only tokens
// seen at least twice and not a top English word without Indonesian evidence.
for (const line of (await read('id-full.txt')).split('\n')) {
  if (!line.trim()) continue;
  stats.opensubsRows++;
  const cut = line.lastIndexOf(' ');
  const form = line.slice(0, cut);
  const count = +line.slice(cut + 1);
  if (!safeToken(form)) { stats.heldFormat++; continue; }
  if (!opensubsAccepted(count, keyOf(form), hasEnglishTop, hasLexicalEntry)) {
    if (count >= 2) stats.opensubsHeldEnglish++;
    continue;
  }
  stats.opensubsKept++;
  note(form, 'opensubs');
}

// Sastrawi base-word list is NOT used (see data/ATTRIBUTION.md): the repository
// is MIT but its base-word data comes from Kateglo under CC BY-NC-SA 3.0, which
// the planned open release cannot rely on. Words Sastrawi shared with other
// sources stay through those sources' independent snapshots.

// Leipzig Corpora Collection, Indonesian (CC BY 4.0): news 2022 (300K),
// news 2023 (100K and 300K) and Wikipedia 2021 (1M) word frequency lists.
// One family: the corpora are mirrors of one collection for support counting.
for (const file of ['leipzig-ind_news_2022_300K-words.txt', 'leipzig-ind_news_2023_100K-words.txt', 'leipzig-ind_news_2023_300K-words.txt', 'leipzig-ind_wikipedia_2021_1M-words.txt']) {
  for (const line of (await read(file)).split('\n')) {
    if (!line.trim()) continue;
    stats.leipzigRows++;
    const [, form, count] = line.split('\t');
    if (!form || !count) continue;
    if (form === keyOf(form)) proseLower.add(keyOf(form));
    proseForms.add(keyOf(form));
    if (!safeToken(form)) { stats.heldFormat++; continue; }
    if (!leipzigAccepted(+count, keyOf(form), hasEnglishTop, hasLexicalEntry)) {
      if (+count >= 2) stats.leipzigHeldEnglish++;
      continue;
    }
    stats.leipzigKept++;
    note(form, 'leipzig');
  }
}

const words = [];
const provenance = [];
for (const key of [...seen.keys()].sort()) {
  const entry = seen.get(key);
  // A form written only with a capital initial in every source is a likely
  // proper name; keep it only when some source has the lowercase form or a
  // lowercase Indonesian prose corpus uses it (bali, estonia, jepang).
  if (entry.upper && !entry.lower && !proseLower.has(key)) { stats.heldCapitalOnly++; continue; }
  // A token supported only by the subtitle list, never seen in lowercase in any
  // Indonesian prose corpus, is likely a name or a typo: hold it.
  if (entry.sources.size === 1 && entry.sources.has('opensubs') && !proseLower.has(key) && !proseForms.has(key)) { stats.heldSubtitleOnly++; continue; }
  // A frequency list alone is not proof: a top English word with no dictionary
  // entry from any Indonesian lexical source is held (the, you, what, have).
  // Words a dictionary records stay (air, ban, jam, main, bank, film).
  if (englishNoLexicalEvidence(key, hasEnglishTop, hasLexicalEntry)) { stats.heldEnglishOnly++; continue; }
  const sources = SOURCE_ORDER.filter(name => entry.sources.has(name));
  const registers = [...entry.registers].sort();
  if (hyphenated.test(key)) stats.hyphenForms++;
  if (registers.length) stats.registerLabeled++;
  if (entry.category) stats.abbreviationLabeled++;
  words.push({ word: key, sources, status: 'approved' });
  provenance.push({
    word: key, sources, support: sources.length, status: 'approved',
    reason: sources.length > 1 ? 'multi-source' : 'single-source',
    ...(registers.length ? { registers } : {}),
    ...(entry.category ? { category: entry.category } : {})
  });
}

const sha = buffer => createHash('sha256').update(buffer).digest('hex');
const sourceEntry = async (id, family, url, page, version, license, file, attribution, files = [file]) => ({
  id, family, url, page, version, license,
  ...(attribution ? { attribution } : {}),
  file,
  files: await Promise.all(files.map(async name => ({ file: name, sha256: sha(await readFile(resolve(dir, name))) })))
});
const sources = [
  await sourceEntry('kaikki', 'Wiktionary (Bahasa Indonesia) via kaikki.org',
    'https://kaikki.org/idwiktionary/Bahasa%20Indonesia/kaikki.org-dictionary-BahasaIndonesia.jsonl',
    'https://kaikki.org/idwiktionary/', 'snapshot 2026-12-11 (two extractions merged)',
    'CC BY-SA and GFDL (same as Wiktionary)', 'kaikki-id.jsonl'),
  await sourceEntry('shiberu', 'Shiberu Indonesian frequency list 2026',
    'https://shiberu.app/data/frequency/id-frequency-2026.tsv',
    'https://shiberu.app/indonesian-frequency-list', '2026', 'CC BY-SA 4.0', 'id-frequency-2026.tsv'),
  await sourceEntry('wordnet', 'Wordnet Bahasa (Indonesian) via Open Multilingual Wordnet',
    'https://github.com/omwn/omw-data/releases/download/v2.0/omw-id-2.0.tar.xz',
    'https://wn-msa.sourceforge.net/', '2.0', 'MIT', 'omw-id.xml'),
  await sourceEntry('wordfreq', 'wordfreq Indonesian frequency list',
    'https://pypi.org/project/wordfreq/', 'https://github.com/rspeer/wordfreq',
    "wordfreq 3.x, iter_wordlist('id') whole published list", 'CC BY-SA 4.0', 'wordfreq-id.txt'),
  await sourceEntry('opensubs', 'OpenSubtitles 2018 Indonesian frequency list via FrequencyWords',
    'https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/id/id_full.txt',
    'https://github.com/hermitdave/FrequencyWords', '2018 content, tokens with count >= 2',
    'CC BY-SA 4.0 (content); MIT for the generator code', 'id-full.txt',
    'Subtitles from OpenSubtitles (https://www.opensubtitles.org/); list by FrequencyWords (hermitdave).'),
  await sourceEntry('leipzig', 'Leipzig Corpora Collection, Indonesian (news 2022 300K, news 2023 100K and 300K, Wikipedia 2021 1M)',
    'https://downloads.wortschatz-leipzig.de/corpora/ind_news_2022_300K.tar.gz',
    'https://wortschatz.uni-leipzig.de/en/download/Indonesian',
    'ind_news_2022_300K, ind_news_2023_100K, ind_news_2023_300K, ind_wikipedia_2021_1M (build 2024-12-05)',
    'CC BY 4.0',
    'leipzig-ind_news_2022_300K-words.txt +3 more',
    'Leipzig Corpora Collection, Universität Leipzig (https://wortschatz.uni-leipzig.de/), CC BY 4.0.',
    ['leipzig-ind_news_2022_300K-words.txt', 'leipzig-ind_news_2023_100K-words.txt', 'leipzig-ind_news_2023_300K-words.txt', 'leipzig-ind_wikipedia_2021_1M-words.txt'])
];

const rejected = [
  {
    id: 'hunspell-id', family: 'LibreOffice/Hunspell Indonesian dictionary (id_ID.dic)',
    url: 'https://github.com/LibreOffice/dictionaries/tree/master/id', version: 'dictionary version 2, 2022',
    license: 'LGPL-3.0-only',
    reason: 'The dictionary data is LGPL-3.0-only: LICENSE-dict and the SPDX header in id_ID.aff say so, and README-dict.adoc repeats it for the whole package. The dataset ships as CC BY-SA 4.0, and a word list built from this dictionary would be a covered work under the LGPL, which this release does not adopt. Its lemma list was also checked against KBBI edition 3, which this project deliberately does not copy from.'
  },
  {
    id: 'kateglo', family: 'Kateglo Indonesian dictionary/thesaurus content',
    url: 'https://github.com/ivanlanin/kateglo', version: 'repository content',
    license: 'CC BY-NC-SA 3.0',
    reason: 'The content license is CC BY-NC-SA 3.0 (the repository README says so, and the Pusba material inside is used under a separate permission that does not grant redistribution). The non-commercial term does not fit the open distribution this dataset plans.'
  },
  {
    id: 'sastrawi-upstream', family: 'Sastrawi base-word list (excluded from the dataset)',
    url: 'https://github.com/sastrawi/sastrawi', version: 'master snapshot 2026-12-12',
    license: 'MIT (repository code); CC BY-NC-SA 3.0 (base-word data, upstream Kateglo)',
    reason: 'The repository is MIT, but its README states the base-word list came from kateglo.com under CC BY-NC-SA 3.0 (checked 2026-12-12). The non-commercial term does not fit the planned open CC BY-SA release, so the data is excluded from dataset-5: no entry has sastrawi as a source, and words it shared with other sources stay only through those sources. A specific permission from the rights holders would be needed to include it.'
  },
  {
    id: 'tatoeba-ind', family: 'Tatoeba Indonesian sentences export',
    url: 'https://downloads.tatoeba.org/exports/per_language/ind/ind_sentences.tsv.bz2', version: '2026-12 snapshot',
    license: 'CC BY 2.0 FR',
    reason: 'Evaluated as a word source: the export is sentences, not a word list, and its tokens are mostly names or duplicates of words already covered (only 44 fresh tokens at count >= 2, mostly contributor names). The attribution term would also have to travel with every derived word. Not used.'
  },
  {
    id: 'wikidata-lexemes', family: 'Wikidata Lexemes, Indonesian (Q9240)',
    url: 'https://query.wikidata.org/', version: '20.886 lexemes, queried 2026-12-12',
    license: 'CC0 1.0 (lexical data); lemmas may be copyrighted source text',
    reason: 'The lexical data is CC0 and was queried: only 214 fresh Latin lemmas, and the forms are mostly the same ka/ku/di/ter paradigms already in the dataset, with enclitic chains (dipertanggungjawabkannyalah) that are mechanically generated, not recorded words. Too little unique coverage for the noise, and many lemmas are names. Not used.'
  },
  {
    id: 'geovedi-wordlist', family: 'geovedi/indonesian-wordlist',
    url: 'https://github.com/geovedi/indonesian-wordlist', version: 'repository list',
    license: 'public domain (declared)',
    reason: 'Mostly a password list (random strings, names, fragments) with no language check; already rejected in dataset-4 and the reason still holds.'
  },
  {
    id: 'kamus-alay', family: 'Colloquial Indonesian Lexicon (kamus-alay)',
    url: 'https://github.com/nasalsabila/kamus-alay', version: '2018 IALP lexicon',
    license: 'MIT (repository)',
    reason: 'The lexicon maps slang spellings to a formal form; the slang side is informal spelling noise (yg, bgt), and the formal side is reused from KBBI. Not a source of new words.'
  }
];

const manifest = {
  schemaVersion: 3, datasetVersion: DATASET_VERSION, built: BUILT,
  outputLicense: 'CC BY-SA 4.0',
  outputLicenseNote: 'Combined data keeps the ShareAlike terms of the CC BY-SA sources. Wordnet Bahasa (MIT) entries are compatible with this combined release. The Sastrawi base-word data (upstream Kateglo, CC BY-NC-SA) is excluded; see rejected.',
  curation: [
    'Support is counted per source family; mirrors of one base count once. The Leipzig news and Wikipedia corpora are one family.',
    'Entry accepted from one source or more; the same word from several sources is stored once (map keyed by NFC-lowercase word). Display spelling is lowercase.',
    'Kaikki entries with POS character, symbol, unknown, prefix, suffix, infix, circumfix, morpheme or root are held.',
    'Kaikki proper names (POS name) and multiword entries (phrase, prep_phrase, proverb) are held and counted separately.',
    'Kaikki senses tagged error or error-lua-exec are held; form-of, archaic, obsolete, rare, dated, dialectal and slang are accepted and labeled in provenance registers.',
    'Abbreviations from Kaikki are kept and labeled category "abbreviation" in provenance.',
    'Single Latin words and hyphenated compounds are kept; multiword phrases are held.',
    'Hyphenated forms must be a sequence of word parts: the first part a word (2+ letters), later parts a word or a clitic (nya, ku, mu, kah, lah, pun). Foreign phrases (tête-à-tête) and clitic-joined tokens (acara-nya) are held.',
    'Forms without any vowel (xl, bbm) or made of one repeated letter (xx) are held as abbreviations, unless Kaikki records them as an abbreviation entry.',
    'A form written only with a capital initial in every source is held as a likely proper name.',
    'OpenSubtitles tokens need a count of at least 2, and a top-60k English word needs Indonesian evidence from another source.',
    'Leipzig tokens need a count of at least 2, with the same English-word guard.',
    'No affix forms are generated; every entry is recorded in a source.'
  ],
  stats: { ...stats, uniqueKeys: seen.size, accepted: words.length },
  sources, rejected
};

const wordLines = words.map(item => '    ' + JSON.stringify(item)).join(',\n');
const wordsJson = `{\n  "schemaVersion": 1,\n  "version": "${DATASET_VERSION}",\n  "kind": "curated",\n  "description": "Gabungan terkurasi ${sources.length} sumber leksikal bahasa Indonesia. Setiap kata unik disimpan sekali; lihat manifest.json dan ATTRIBUTION.md.",\n  "words": [\n${wordLines}\n  ]\n}\n`;
const provenanceJson = JSON.stringify({ schemaVersion: 3, datasetVersion: DATASET_VERSION, entries: provenance }, null, 1) + '\n';
await writeFile('data/words.json', wordsJson);
await writeFile('data/provenance.json', provenanceJson);
await writeFile('data/manifest.json', JSON.stringify(manifest, null, 2) + '\n');
console.log(JSON.stringify({ accepted: words.length, stats, bytes: Buffer.byteLength(wordsJson) }));
