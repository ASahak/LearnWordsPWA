import { defineStore } from "pinia";
import { computed, ref } from "vue";
import { DEFAULT_LANG, TRANSLATION_KEY } from "@/lib/constants";
import {
  createWord,
  findDuplicate,
  insertWord,
  normalize,
  removeWordFrom,
  updateWordIn,
} from "@/lib/words";
import { gradeChanges, learnedReview } from "@/lib/review";
import {
  addLanguage as addLanguageDoc,
  ensureUserDoc,
  mutateGroups,
  mutateWords,
  setCurrentLanguage,
  subscribeUserDoc,
} from "@/firebase/userDoc";

const HIGHLIGHT_MS = 2200;

export const useLibraryStore = defineStore("library", () => {
  const uid = ref(null);
  const profile = ref(null);
  const status = ref("idle"); // idle | loading | ready | error
  const error = ref(null);
  const highlightId = ref(null);
  let unsubscribe = null;
  let highlightTimer = null;

  const lang = computed(() => profile.value?.language || DEFAULT_LANG);
  const languages = computed(() => {
    const list = profile.value?.languages;
    return Array.isArray(list) && list.length ? list : [lang.value];
  });
  const words = computed(() => {
    const list = profile.value?.words?.[lang.value];
    return Array.isArray(list) ? list : [];
  });
  const groups = computed(() => {
    const list = profile.value?.groups?.[lang.value];
    return Array.isArray(list) ? list : [];
  });
  const learnedCount = computed(() => words.value.filter((w) => w.isLearned).length);
  const wordCounts = computed(() =>
    Object.fromEntries(
      languages.value.map((code) => {
        const list = profile.value?.words?.[code];
        return [code, Array.isArray(list) ? list.length : 0];
      }),
    ),
  );

  function connect(nextUid) {
    if (nextUid === uid.value) return;
    unsubscribe?.();
    unsubscribe = null;
    uid.value = nextUid;
    profile.value = null;
    error.value = null;
    status.value = nextUid ? "loading" : "idle";
    if (!nextUid) return;

    unsubscribe = subscribeUserDoc(
      nextUid,
      (data) => {
        if (!data) {
          // Brand-new account: create the document. The snapshot fires again once it exists.
          ensureUserDoc(nextUid).catch(fail);
          return;
        }
        profile.value = data;
        status.value = "ready";
      },
      fail,
    );
  }

  function fail(err) {
    console.error(err);
    error.value = err?.message || String(err);
    status.value = "error";
  }

  function retry() {
    const current = uid.value;
    uid.value = null;
    connect(current);
  }

  function highlight(id) {
    clearTimeout(highlightTimer);
    highlightId.value = id;
    highlightTimer = setTimeout(() => (highlightId.value = null), HIGHLIGHT_MS);
  }

  const requireUid = () => {
    if (!uid.value) throw new Error("You are signed out.");
    return uid.value;
  };

  const duplicateError = (term) => new Error(`"${normalize(term)}" is already in your list.`);

  async function addWord({ term, translation, groupName }) {
    const code = lang.value;
    const word = createWord({ lang: code, term, translation, groupName });
    await mutateWords(requireUid(), code, (list) => {
      if (findDuplicate(list, code, term)) throw duplicateError(term);
      return insertWord(list, word);
    });
    highlight(word.publication);
    return word;
  }

  async function updateWord(id, { term, translation, groupName, isLearned }) {
    const code = lang.value;
    const changes = {};
    if (term !== undefined) changes[code] = normalize(term);
    if (translation !== undefined) changes[TRANSLATION_KEY] = normalize(translation);
    if (groupName !== undefined) changes.groupName = groupName || "";
    if (isLearned !== undefined) changes.isLearned = Boolean(isLearned);

    await mutateWords(requireUid(), code, (list) => {
      if (term !== undefined && findDuplicate(list, code, term, id)) throw duplicateError(term);
      const current = list.find((w) => w.publication === id);
      const review = current && isLearned !== undefined && learnedReview(current, isLearned);
      return updateWordIn(list, id, review ? { ...changes, review } : changes);
    });
    highlight(id);
  }

  // Records a daily-review answer. `code` is passed in so a language switch on
  // another device mid-session can't send the grade to the wrong list.
  async function reviewWord(code, id, grade) {
    await mutateWords(requireUid(), code, (list) => {
      const current = list.find((w) => w.publication === id);
      if (!current) throw new Error("This word no longer exists. It may have been deleted.");
      return updateWordIn(list, id, gradeChanges(current, grade));
    });
  }

  async function deleteWord(id) {
    let removed = null;
    await mutateWords(requireUid(), lang.value, (list) => {
      removed = list.find((w) => w.publication === id) ?? null;
      return removeWordFrom(list, id);
    });
    return removed;
  }

  // Puts a just-deleted word back exactly as it was (used by "Undo").
  async function restoreWord(word, code = lang.value) {
    await mutateWords(requireUid(), code, (list) =>
      list.some((w) => w.publication === word.publication) ? list : insertWord(list, word),
    );
    highlight(word.publication);
  }

  async function addGroup(name) {
    const clean = name.trim();
    if (!clean) throw new Error("Group name can't be empty.");
    await mutateGroups(requireUid(), lang.value, (list) => {
      if (list.some((g) => normalize(g) === normalize(clean))) {
        throw new Error(`Group "${clean}" already exists.`);
      }
      return [...list, clean];
    });
    return clean;
  }

  const switchLanguage = (code) => setCurrentLanguage(requireUid(), code);
  const addLanguage = (code) => addLanguageDoc(requireUid(), code);

  return {
    uid,
    status,
    error,
    lang,
    languages,
    words,
    groups,
    learnedCount,
    wordCounts,
    highlightId,
    connect,
    retry,
    addWord,
    updateWord,
    reviewWord,
    deleteWord,
    restoreWord,
    addGroup,
    switchLanguage,
    addLanguage,
  };
});
