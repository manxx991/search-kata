// Curation rules shared by scripts/build-dataset.mjs and scripts/check-dataset.mjs.
// One module so the build and the self-check cannot drift apart.
export const nfc = value => value.normalize('NFC');
export const keyOf = value => nfc(value).toLowerCase();
export const latinWord = /^[a-z\u00e0-\u024f\u0300-\u036f]+$/u;
export const hyphenated = /^[a-z\u00e0-\u024f\u0300-\u036f]+(-[a-z\u00e0-\u024f\u0300-\u036f]+)+$/u;
export const phrase = /^[a-z\u00e0-\u024f\u0300-\u036f]+( [a-z\u00e0-\u024f\u0300-\u036f]+)+$/u;
export const vowel = /[aeiou\u00e0-\u00e5\u00e8-\u00ef\u00f2-\u00f6\u00f9-\u00fc]/;
export const hyphen = /-/;

// English contamination guard: a top-60k English word is held when no
// Indonesian lexical source (Kaikki, Wordnet, Sastrawi) records it. Frequency
// in Indonesian corpora is not enough on its own: subtitles, web text and
// English loanwords put English function words (the, you, what, have) high in
// every Indonesian frequency list. A word recorded by a dictionary keeps its
// entry even when English shares the shape (air, ban, jam, main, bank, film).
export const englishNoLexicalEvidence = (word, isEnglishTop, hasLexicalEntry) =>
  isEnglishTop(word) && !hasLexicalEntry(word);

// OpenSubtitles is a subtitle corpus, so its tokens are usage evidence, not
// word proof. Keep a token when it occurs at least twice and passes the guard.
export const opensubsAccepted = (count, word, isEnglishTop, hasLexicalEntry) =>
  count >= 2 && !englishNoLexicalEvidence(word, isEnglishTop, hasLexicalEntry);

// Leipzig corpora (news, Wikipedia) are Indonesian text, so a token is kept at
// count >= 2 with the same English guard applied per corpus family.
export const leipzigAccepted = (count, word, isEnglishTop, hasLexicalEntry) =>
  count >= 2 && !englishNoLexicalEvidence(word, isEnglishTop, hasLexicalEntry);

// A frequency list alone (wordfreq, Shiberu) is a usage signal, not a word
// proof: a top English word from such a list needs a dictionary entry too.
export const frequencyOnlyAccepted = (word, isEnglishTop, hasLexicalEntry) =>
  !englishNoLexicalEvidence(word, isEnglishTop, hasLexicalEntry);

// Hyphenated forms: a genuine compound/reduplication is a sequence of whole
// words (asal-usul, rumah-rumahan, jual-beli). A hyphen joining a clitic
// (acara-nya), a stray letter (hari-h, a-a-aku) or a foreign phrase
// (tête-à-tête) is not a word. Clitics may follow a word part (beradik-berkakaknya)
// but never the first part.
const clitic = /^(nya|ku|mu|kah|lah|pun|tah)$/;
export const hyphenShape = part => (clitic.test(part) ? 'clitic' : part.length >= 2 ? 'word' : 'short');
export const hyphenAccepted = parts => parts.length >= 2
  && hyphenShape(parts[0]) === 'word'
  && parts.slice(1).every(part => hyphenShape(part) !== 'short');
