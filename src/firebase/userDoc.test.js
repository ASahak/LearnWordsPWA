// Runs every write path against an in-memory copy of a real-shaped user
// document to prove nothing outside the targeted field is changed or lost.
import { beforeEach, describe, expect, it, vi } from "vitest";

const store = vi.hoisted(() => ({ doc: null, writes: [] }));

vi.mock("./app", () => ({ db: {} }));
vi.mock("firebase/firestore", () => {
  const setPath = (obj, path, value) => {
    const keys = path.split(".");
    let cur = obj;
    for (const key of keys.slice(0, -1)) cur = cur[key] ??= {};
    cur[keys.at(-1)] = value;
  };
  return {
    doc: (_db, ...path) => path.join("/"),
    onSnapshot: vi.fn(),
    runTransaction: async (_db, fn) => {
      const pending = [];
      const t = {
        get: async () => ({
          exists: () => store.doc !== null,
          data: () => structuredClone(store.doc),
        }),
        update: (_ref, changes) => pending.push(["update", changes]),
        set: (_ref, data) => pending.push(["set", data]),
      };
      const result = await fn(t);
      // Commit only if the transaction function didn't throw.
      for (const [kind, payload] of pending) {
        store.writes.push([kind, payload]);
        if (kind === "set") store.doc = structuredClone(payload);
        else for (const [path, value] of Object.entries(payload)) setPath(store.doc, path, value);
      }
      return result;
    },
  };
});

const { addLanguage, ensureUserDoc, mutateGroups, mutateWords, setCurrentLanguage } =
  await import("./userDoc");
const { insertWord, removeWordFrom, updateWordIn } = await import("@/lib/words");

const realDoc = () => ({
  language: "en",
  languages: ["en", "fr"],
  words: {
    en: [
      { en: "apple", arm: "խնձոր", publication: 1, isLearned: false, groupName: "food" },
      { en: "car", arm: "մեքենա", publication: 2, isLearned: true, groupName: "" },
    ],
    fr: [{ fr: "chat", arm: "կատու", publication: 3, isLearned: false, groupName: "" }],
    de: [{ de: "hund", arm: "շուն", publication: 4, isLearned: false, groupName: "" }],
  },
  groups: { en: ["food"], fr: [] },
  someFutureField: { keep: true },
});

beforeEach(() => {
  store.doc = realDoc();
  store.writes = [];
});

const otherFieldsUnchanged = (before, after, exceptPath) => {
  const strip = (d) => {
    const copy = structuredClone(d);
    const [field, lang] = exceptPath.split(".");
    if (lang) delete copy[field][lang];
    else delete copy[field];
    return copy;
  };
  expect(strip(after)).toEqual(strip(before));
};

describe("mutateWords", () => {
  it("adds a word, touching only words.<lang>", async () => {
    const before = realDoc();
    const word = { en: "dog", arm: "շուն", publication: 9, isLearned: false, groupName: "" };
    await mutateWords("u1", "en", (list) => insertWord(list, word));
    expect(store.doc.words.en).toEqual([...before.words.en, word]);
    expect(store.writes).toEqual([["update", { "words.en": store.doc.words.en }]]);
    otherFieldsUnchanged(before, store.doc, "words.en");
  });

  it("updates and deletes one word, leaving the rest", async () => {
    await mutateWords("u1", "en", (list) => updateWordIn(list, 1, { isLearned: true }));
    expect(store.doc.words.en[0]).toMatchObject({
      en: "apple",
      isLearned: true,
      groupName: "food",
    });
    await mutateWords("u1", "en", (list) => removeWordFrom(list, 2));
    expect(store.doc.words.en.map((w) => w.publication)).toEqual([1]);
    expect(store.doc.words.fr).toEqual(realDoc().words.fr);
  });

  it("creates the list for a language that has none yet", async () => {
    store.doc.words = { en: [] };
    await mutateWords("u1", "it", (list) => insertWord(list, { it: "ciao", publication: 5 }));
    expect(store.doc.words).toEqual({ en: [], it: [{ it: "ciao", publication: 5 }] });
  });

  it("refuses writes that would remove or add more than one word", async () => {
    await expect(mutateWords("u1", "en", () => [])).rejects.toThrow(/more than one/);
    await expect(mutateWords("u1", "en", (l) => [...l, {}, {}])).rejects.toThrow(/more than one/);
    expect(store.writes).toEqual([]);
    expect(store.doc).toEqual(realDoc());
  });

  it("refuses to write when the document is missing or malformed", async () => {
    store.doc = null;
    await expect(mutateWords("u1", "en", (l) => l)).rejects.toThrow(/could not be found/);
    store.doc = { ...realDoc(), words: { en: "not-a-list" } };
    await expect(mutateWords("u1", "en", (l) => l)).rejects.toThrow(/Unexpected/);
    store.doc = { ...realDoc(), words: [] };
    await expect(mutateWords("u1", "en", (l) => l)).rejects.toThrow(/Unexpected/);
    expect(store.writes).toEqual([]);
  });

  it("rejects invalid language codes (no field-path injection)", async () => {
    await expect(mutateWords("u1", "en.x", (l) => l)).rejects.toThrow(/Invalid language/);
    await expect(mutateWords("u1", "", (l) => l)).rejects.toThrow(/Invalid language/);
  });

  it("writes nothing when the mutation throws", async () => {
    await expect(
      mutateWords("u1", "en", () => {
        throw new Error("duplicate");
      }),
    ).rejects.toThrow("duplicate");
    expect(store.writes).toEqual([]);
  });
});

describe("mutateGroups", () => {
  it("adds a group without touching words", async () => {
    await mutateGroups("u1", "en", (list) => [...list, "verbs"]);
    expect(store.doc.groups).toEqual({ en: ["food", "verbs"], fr: [] });
    expect(store.doc.words).toEqual(realDoc().words);
  });
});

describe("addLanguage", () => {
  it("keeps existing words for a language that was missing from `languages`", async () => {
    // Old app bug: this reset words.de to [] and lost the word.
    await addLanguage("u1", "de");
    expect(store.doc.words.de).toEqual(realDoc().words.de);
    expect(store.doc.languages).toEqual(["en", "fr", "de"]);
    expect(store.doc.language).toBe("de");
    expect(store.doc.groups.de).toEqual([]);
  });

  it("initialises empty lists only when absent", async () => {
    await addLanguage("u1", "es");
    expect(store.doc.words.es).toEqual([]);
    expect(store.doc.groups.es).toEqual([]);
    expect(store.doc.words.en).toEqual(realDoc().words.en);
    expect(store.doc.someFutureField).toEqual({ keep: true });
  });

  it("switching to an already added language changes only `language`", async () => {
    await addLanguage("u1", "fr");
    expect(store.writes).toEqual([["update", { language: "fr" }]]);
  });
});

describe("setCurrentLanguage", () => {
  it("only switches to languages the user has", async () => {
    await setCurrentLanguage("u1", "fr");
    expect(store.writes).toEqual([["update", { language: "fr" }]]);
    await expect(setCurrentLanguage("u1", "es")).rejects.toThrow();
  });
});

describe("ensureUserDoc", () => {
  it("never overwrites an existing document", async () => {
    await ensureUserDoc("u1");
    expect(store.writes).toEqual([]);
    expect(store.doc).toEqual(realDoc());
  });

  it("creates the default document for a new account", async () => {
    store.doc = null;
    await ensureUserDoc("u1");
    expect(store.doc).toEqual({
      language: "en",
      languages: ["en"],
      words: { en: [] },
      groups: { en: [] },
    });
  });
});
