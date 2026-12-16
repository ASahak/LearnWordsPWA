const API = "https://api.dictionaryapi.dev/api/v2/entries/en/";

// Looks up English definitions/examples. A term like "run, sprint" is looked up
// word by word; words the dictionary doesn't know are reported as missing.
export async function lookupDefinitions(term, { signal } = {}) {
  const words = [
    ...new Set(
      term
        .split(",")
        .map((w) => w.trim())
        .filter(Boolean),
    ),
  ];

  const results = await Promise.all(
    words.map(async (word) => {
      const res = await fetch(API + encodeURIComponent(word), { signal });
      if (res.status === 404) return { word, meanings: [] };
      if (!res.ok) throw new Error("The dictionary service is unavailable right now.");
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
              });
            }
          }
        }
      }
      return { word, meanings };
    }),
  );
  return results;
}
