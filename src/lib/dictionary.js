const WIKTIONARY_API = "https://en.wiktionary.org/api/rest_v1/page/definition/";
// English-only reserve, used when Wiktionary is down or has nothing for an English word.
const FREE_DICTIONARY_API = "https://api.dictionaryapi.dev/api/v2/entries/en/";

// Wikimedia asks browser clients to identify themselves with this header.
const WIKTIONARY_HEADERS = {
  "Api-User-Agent": "LearnWordsPWA (https://github.com/ASahak/LearnWordsPWA)",
};

// App language code -> Wiktionary language section.
const WIKTIONARY_LANG = { cn: "zh" };

const UNAVAILABLE = "The dictionary service is unavailable right now.";

// Looks up definitions/examples for a word in the given language. A term like
// "run, sprint" is looked up word by word; unknown words come back with no meanings.
export async function lookupDefinitions(term, lang, { signal } = {}) {
  const words = [
    ...new Set(
      term
        .split(",")
        .map((w) => w.trim())
        .filter(Boolean),
    ),
  ];
  return Promise.all(words.map((word) => lookupWord(word, lang, signal)));
}

async function lookupWord(word, lang, signal) {
  let meanings;
  try {
    meanings = await fromWiktionary(word, lang, signal);
  } catch (err) {
    if (err.name === "AbortError" || lang !== "en") throw err;
    meanings = [];
  }
  if (!meanings.length && lang === "en") meanings = await fromFreeDictionary(word, signal);
  return { word, meanings };
}

async function fromWiktionary(word, lang, signal) {
  const section = WIKTIONARY_LANG[lang] ?? lang;
  // Words are stored lowercase, but German nouns live under their capitalised title.
  const titles = [word];
  const capitalised = word.charAt(0).toUpperCase() + word.slice(1);
  if (lang === "de" && capitalised !== word) titles.unshift(capitalised);

  const pages = await Promise.all(titles.map((title) => fetchWiktionary(title, signal)));
  const meanings = [];
  for (const page of pages) {
    for (const entry of page?.[section] ?? []) {
      for (const d of entry.definitions ?? []) {
        const definition = toText(d.definition);
        if (!definition) continue;
        const parsed = d.parsedExamples?.[0];
        meanings.push({
          partOfSpeech: entry.partOfSpeech?.toLowerCase() ?? "",
          definition,
          example: toText(parsed?.example ?? d.examples?.[0]) || null,
          exampleTranslation: toText(parsed?.translation) || null,
        });
      }
    }
  }
  // Wiktionary lists symbols and letters first (e.g. ISO codes); keep them after real senses.
  return meanings.sort((a, b) => isMinorSense(a) - isMinorSense(b));
}

const MINOR_PARTS_OF_SPEECH = new Set(["symbol", "letter"]);
const isMinorSense = (meaning) => MINOR_PARTS_OF_SPEECH.has(meaning.partOfSpeech);

async function fetchWiktionary(title, signal) {
  const res = await fetch(WIKTIONARY_API + encodeURIComponent(title.replace(/ /g, "_")), {
    headers: WIKTIONARY_HEADERS,
    signal,
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(UNAVAILABLE);
  return res.json();
}

async function fromFreeDictionary(word, signal) {
  const res = await fetch(FREE_DICTIONARY_API + encodeURIComponent(word), { signal });
  if (res.status === 404) return [];
  if (!res.ok) throw new Error(UNAVAILABLE);
  const entries = await res.json();
  const meanings = [];
  for (const entry of entries) {
    for (const meaning of entry.meanings ?? []) {
      for (const d of meaning.definitions ?? []) {
        if (d.definition) {
          meanings.push({
            partOfSpeech: meaning.partOfSpeech,
            definition: d.definition,
            example: d.example ?? null,
            exampleTranslation: null,
          });
        }
      }
    }
  }
  return meanings;
}

// Wiktionary returns HTML fragments; keep only their text.
function toText(html) {
  if (!html) return "";
  const doc = new DOMParser().parseFromString(html, "text/html");
  return doc.body.textContent.replace(/\s+/g, " ").trim();
}
