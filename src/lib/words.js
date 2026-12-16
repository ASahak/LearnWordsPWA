// Pure helpers for word lists. Firestore writes are built from these, so they
// must never drop words or fields they were not asked to touch.
import { TRANSLATION_KEY } from "./constants";

export const normalize = (value) => (value ?? "").toString().trim().toLowerCase();

export const termOf = (word, lang) => word?.[lang] ?? "";
export const translationOf = (word) => word?.[TRANSLATION_KEY] ?? "";

export function findDuplicate(words, lang, term, exceptId) {
  const needle = normalize(term);
  if (!needle) return null;
  return (
    words.find((w) => w.publication !== exceptId && normalize(termOf(w, lang)) === needle) ?? null
  );
}

export function createWord({ lang, term, translation, groupName, now = Date.now() }) {
  return {
    [lang]: normalize(term),
    [TRANSLATION_KEY]: normalize(translation),
    groupName: groupName || "",
    isLearned: false,
    publication: now,
  };
}

export function insertWord(list, word) {
  if (list.some((w) => w.publication === word.publication)) {
    throw new Error("A word with this id already exists.");
  }
  return [...list, word];
}

export function updateWordIn(list, id, changes) {
  const index = list.findIndex((w) => w.publication === id);
  if (index === -1) throw new Error("This word no longer exists. It may have been deleted.");
  const next = [...list];
  // Merge so any field we don't know about survives the update.
  next[index] = { ...list[index], ...changes, publication: id };
  return next;
}

export function removeWordFrom(list, id) {
  const next = list.filter((w) => w.publication !== id);
  if (next.length === list.length) throw new Error("This word was already deleted.");
  return next;
}

const compareText = (a, b) => a.localeCompare(b, undefined, { sensitivity: "base" });

export function filterWords(
  words,
  { lang, status = "all", group = "", query = "", sort = "newest" },
) {
  const q = normalize(query);
  const result = words.filter((w) => {
    if (status === "learned" && !w.isLearned) return false;
    if (status === "learning" && w.isLearned) return false;
    if (group && w.groupName !== group) return false;
    if (q && !normalize(termOf(w, lang)).includes(q) && !normalize(translationOf(w)).includes(q)) {
      return false;
    }
    return true;
  });

  const byDate = (a, b) => (a.publication ?? 0) - (b.publication ?? 0);
  const sorters = {
    newest: (a, b) => byDate(b, a),
    oldest: byDate,
    "a-z": (a, b) => compareText(termOf(a, lang), termOf(b, lang)),
    "z-a": (a, b) => compareText(termOf(b, lang), termOf(a, lang)),
  };
  return result.sort(sorters[sort] ?? sorters.newest);
}
