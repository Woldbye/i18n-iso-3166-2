const SCRIPTS =
  'Latin Cyrillic Arabic Han Hiragana Katakana Hangul Devanagari Greek Hebrew Thai Bengali Tamil Telugu Kannada ' +
  'Malayalam Gujarati Gurmukhi Oriya Sinhala Georgian Armenian Ethiopic Khmer Lao Myanmar Tibetan Thaana Mongolian ' +
  'Syriac Tifinagh Nko Canadian_Aboriginal Cherokee Javanese Balinese Sundanese Batak Buginese Cham Lisu Yi Vai Adlam ' +
  'Gothic Glagolitic Coptic Runic Meetei_Mayek Ol_Chiki Bopomofo Deseret Shavian Chakma Newa Hanifi_Rohingya Tai_Le ' +
  'New_Tai_Lue Tai_Tham Tai_Viet Syloti_Nagri Lepcha Limbu Saurashtra Kayah_Li Rejang Osage Bamum Kaithi Brahmi';
const TESTS = SCRIPTS.split(' ').map((script) => [script, new RegExp(`\\p{Script=${script}}`, 'u')]);
const SHARED = /[\p{Script=Common}\p{Script=Inherited}]/u;
const LETTER = /\p{L}/u;
const MIN_SHARE = 0.05;
const ALWAYS = { ja: ['Han', 'Hiragana', 'Katakana'] };

const known = new Map();

function scriptOf(letter) {
  if (!known.has(letter)) known.set(letter, TESTS.find(([, test]) => test.test(letter))?.[0] ?? 'Other');
  return known.get(letter);
}

/* The scripts a label is written in. Digits, punctuation and letters shared between scripts do not count. */
export function scriptsOf(label) {
  const scripts = new Set();
  for (const letter of label) {
    if (LETTER.test(letter) && !SHARED.test(letter)) scripts.add(scriptOf(letter));
  }
  return scripts;
}

/* The scripts a language is written in, read off its labels: those that at least 5% of them use. That
   keeps out the stray label in another script, such as an English one in the Korean slot. */
export function acceptedScripts(language, labels) {
  const uses = new Map();
  for (const label of labels) {
    for (const script of scriptsOf(label)) uses.set(script, (uses.get(script) ?? 0) + 1);
  }
  const accepted = new Set(ALWAYS[language] ?? []);
  for (const [script, count] of uses) {
    if (count >= labels.length * MIN_SHARE) accepted.add(script);
  }
  return accepted;
}
