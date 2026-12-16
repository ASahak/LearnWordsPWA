import { afterEach, describe, expect, it, vi } from "vitest";
import { lookupDefinitions } from "./dictionary";

const json = (body, status = 200) => ({ ok: status < 400, status, json: async () => body });

const wiktionaryPage = (section, definition, example) => ({
  [section]: [
    {
      partOfSpeech: "Noun",
      definitions: [
        {
          definition: `<a href="/wiki/x">${definition}</a>`,
          parsedExamples: example
            ? [{ example: `<b>${example}</b>`, translation: "translated" }]
            : [],
        },
      ],
    },
  ],
});

const freeDictionaryEntry = [
  {
    meanings: [
      { partOfSpeech: "verb", definitions: [{ definition: "to move fast", example: "run!" }] },
    ],
  },
];

// Routes each request by host; a handler may be an Error to simulate a network failure.
function mockFetch({ wiktionary = {}, free = null }) {
  const fn = vi.fn(async (url) => {
    const isWiktionary = url.includes("wiktionary.org");
    const title = decodeURIComponent(url.split("/").pop());
    const handler = isWiktionary ? wiktionary[title] : free;
    if (handler instanceof Error) throw handler;
    return handler ?? json({ title: "Not found" }, 404);
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}

afterEach(() => vi.unstubAllGlobals());

describe("lookupDefinitions", () => {
  it("reads definitions and examples from Wiktionary, stripping HTML", async () => {
    mockFetch({ wiktionary: { maison: json(wiktionaryPage("fr", "house", "Ma maison")) } });
    const [result] = await lookupDefinitions("maison", "fr");
    expect(result).toEqual({
      word: "maison",
      meanings: [
        {
          partOfSpeech: "noun",
          definition: "house",
          example: "Ma maison",
          exampleTranslation: "translated",
        },
      ],
    });
  });

  it("maps the app's Chinese code to Wiktionary's", async () => {
    mockFetch({ wiktionary: { 房子: json(wiktionaryPage("zh", "house")) } });
    const [result] = await lookupDefinitions("房子", "cn");
    expect(result.meanings[0].definition).toBe("house");
  });

  it("also looks up the capitalised German noun", async () => {
    const fetch = mockFetch({ wiktionary: { Haus: json(wiktionaryPage("de", "house")) } });
    const [result] = await lookupDefinitions("haus", "de");
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(result.meanings.map((m) => m.definition)).toEqual(["house"]);
  });

  it("lists symbol and letter senses after the real ones", async () => {
    const page = {
      en: [
        { partOfSpeech: "Symbol", definitions: [{ definition: "ISO code" }] },
        { partOfSpeech: "Verb", definitions: [{ definition: "to move fast" }] },
      ],
    };
    mockFetch({ wiktionary: { run: json(page) } });
    const [result] = await lookupDefinitions("run", "en");
    expect(result.meanings.map((m) => m.definition)).toEqual(["to move fast", "ISO code"]);
  });

  it("falls back to the free dictionary when Wiktionary fails for English", async () => {
    const fetch = mockFetch({
      wiktionary: { run: new TypeError("Failed to fetch") },
      free: json(freeDictionaryEntry),
    });
    const [result] = await lookupDefinitions("run", "en");
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(result.meanings[0]).toMatchObject({ definition: "to move fast", example: "run!" });
  });

  it("falls back to the free dictionary when Wiktionary has no English entry", async () => {
    mockFetch({
      wiktionary: { run: json(wiktionaryPage("fr", "nope")) },
      free: json(freeDictionaryEntry),
    });
    const [result] = await lookupDefinitions("run", "en");
    expect(result.meanings[0].definition).toBe("to move fast");
  });

  it("does not use the English fallback for other languages", async () => {
    const fetch = mockFetch({
      wiktionary: { maison: json({}, 503) },
      free: json(freeDictionaryEntry),
    });
    await expect(lookupDefinitions("maison", "fr")).rejects.toThrow(/unavailable/);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("reports unknown words as having no meanings", async () => {
    mockFetch({});
    const [result] = await lookupDefinitions("qwzxv", "en");
    expect(result).toEqual({ word: "qwzxv", meanings: [] });
  });

  it("does not fall back after an abort", async () => {
    const abort = new DOMException("Aborted", "AbortError");
    const fetch = mockFetch({ wiktionary: { run: abort }, free: json(freeDictionaryEntry) });
    await expect(lookupDefinitions("run", "en")).rejects.toThrow("Aborted");
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
