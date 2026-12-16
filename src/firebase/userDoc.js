// All Firestore access for the users/{uid} document.
//
// Shape (unchanged from the original app):
//   { language, languages: [code], words: { [code]: Word[] }, groups: { [code]: string[] } }
//
// Safety rules every write here follows:
//   - runs in a transaction against the latest server copy, never a stale local copy
//   - refuses to write when the document is missing or a field has an unexpected type
//   - updates only the single field path it owns (e.g. "words.en"), never whole maps
//   - a word-list write may change the list length by at most one
import { doc, onSnapshot, runTransaction } from "firebase/firestore";
import { db } from "./app";
import { DEFAULT_LANG } from "@/lib/constants";

const userRef = (uid) => doc(db, "users", uid);

const assertLang = (lang) => {
  if (!/^[a-z]{2,8}$/.test(lang ?? "")) throw new Error(`Invalid language code: ${lang}`);
};

export function subscribeUserDoc(uid, onData, onError) {
  return onSnapshot(userRef(uid), (snap) => onData(snap.exists() ? snap.data() : null), onError);
}

// Creates the document only if it does not exist yet. Never overwrites.
export async function ensureUserDoc(uid) {
  const ref = userRef(uid);
  await runTransaction(db, async (t) => {
    const snap = await t.get(ref);
    if (snap.exists()) return;
    t.set(ref, {
      language: DEFAULT_LANG,
      languages: [DEFAULT_LANG],
      words: { [DEFAULT_LANG]: [] },
      groups: { [DEFAULT_LANG]: [] },
    });
  });
}

async function mutateList(uid, field, lang, mutate, maxLengthChange) {
  assertLang(lang);
  const ref = userRef(uid);
  return runTransaction(db, async (t) => {
    const snap = await t.get(ref);
    if (!snap.exists()) throw new Error("Your account data could not be found.");
    const map = snap.data()[field];
    if (map !== undefined && (map === null || typeof map !== "object" || Array.isArray(map))) {
      throw new Error(`Unexpected "${field}" format — nothing was changed.`);
    }
    const current = map?.[lang] ?? [];
    if (!Array.isArray(current)) {
      throw new Error(`Unexpected "${field}.${lang}" format — nothing was changed.`);
    }
    const next = mutate(current);
    if (!Array.isArray(next) || Math.abs(next.length - current.length) > maxLengthChange) {
      throw new Error("Refusing a change that would affect more than one item.");
    }
    t.update(ref, { [`${field}.${lang}`]: next });
    return next;
  });
}

export const mutateWords = (uid, lang, mutate) => mutateList(uid, "words", lang, mutate, 1);
export const mutateGroups = (uid, lang, mutate) => mutateList(uid, "groups", lang, mutate, 1);

export async function setCurrentLanguage(uid, lang) {
  assertLang(lang);
  const ref = userRef(uid);
  await runTransaction(db, async (t) => {
    const snap = await t.get(ref);
    if (!snap.exists()) throw new Error("Your account data could not be found.");
    const languages = snap.data().languages ?? [];
    if (!languages.includes(lang)) throw new Error("Add this language before switching to it.");
    t.update(ref, { language: lang });
  });
}

// Adds a language and switches to it. Existing words for that language are kept.
export async function addLanguage(uid, lang) {
  assertLang(lang);
  const ref = userRef(uid);
  await runTransaction(db, async (t) => {
    const snap = await t.get(ref);
    if (!snap.exists()) throw new Error("Your account data could not be found.");
    const data = snap.data();
    const languages = Array.isArray(data.languages) ? data.languages : [];
    const changes = { language: lang };
    if (!languages.includes(lang)) changes.languages = [...languages, lang];
    // Initialise a list only when it is absent — never replace one that holds data.
    for (const field of ["words", "groups"]) {
      const list = data[field]?.[lang];
      if (list === undefined) changes[`${field}.${lang}`] = [];
      else if (!Array.isArray(list)) {
        throw new Error(`Unexpected "${field}.${lang}" format — nothing was changed.`);
      }
    }
    t.update(ref, changes);
  });
}
