import { describe, expect, it } from "vitest";
import {
  createWord,
  filterWords,
  findDuplicate,
  insertWord,
  removeWordFrom,
  updateWordIn,
} from "./words";

const w = (en, arm, publication, extra = {}) => ({
  en,
  arm,
  publication,
  isLearned: false,
  groupName: "",
  ...extra,
});

const list = [
  w("apple", "խնձոր", 100, { groupName: "food" }),
  w("Banana", "բանան", 300, { isLearned: true, groupName: "food" }),
  w("car", "մեքենա", 200),
];

describe("filterWords", () => {
  const ids = (words) => words.map((x) => x.publication);

  it("puts the newest word first by default", () => {
    expect(ids(filterWords(list, { lang: "en" }))).toEqual([300, 200, 100]);
  });

  it("puts a just-added word at the top", () => {
    const added = insertWord(
      list,
      createWord({ lang: "en", term: "zebra", translation: "զեբր", now: 999 }),
    );
    expect(filterWords(added, { lang: "en" })[0].en).toBe("zebra");
  });

  it("sorts oldest, A-Z and Z-A (case-insensitive)", () => {
    expect(ids(filterWords(list, { lang: "en", sort: "oldest" }))).toEqual([100, 200, 300]);
    expect(ids(filterWords(list, { lang: "en", sort: "a-z" }))).toEqual([100, 300, 200]);
    expect(ids(filterWords(list, { lang: "en", sort: "z-a" }))).toEqual([200, 300, 100]);
  });

  it("filters by status, group and search in both languages", () => {
    expect(ids(filterWords(list, { lang: "en", status: "learned" }))).toEqual([300]);
    expect(ids(filterWords(list, { lang: "en", status: "learning" }))).toEqual([200, 100]);
    expect(ids(filterWords(list, { lang: "en", group: "food" }))).toEqual([300, 100]);
    expect(ids(filterWords(list, { lang: "en", query: "  BAN " }))).toEqual([300]);
    expect(ids(filterWords(list, { lang: "en", query: "մեք" }))).toEqual([200]);
  });

  it("does not mutate the input", () => {
    const copy = structuredClone(list);
    filterWords(list, { lang: "en", sort: "a-z" });
    expect(list).toEqual(copy);
  });
});

describe("findDuplicate", () => {
  it("matches ignoring case and spaces, excluding the word being edited", () => {
    expect(findDuplicate(list, "en", " banana ")?.publication).toBe(300);
    expect(findDuplicate(list, "en", "banana", 300)).toBeNull();
    expect(findDuplicate(list, "en", "")).toBeNull();
  });
});

describe("list mutations", () => {
  it("createWord keeps the original document shape", () => {
    expect(
      createWord({ lang: "fr", term: " Chat ", translation: "Կատու", groupName: "", now: 5 }),
    ).toEqual({
      fr: "chat",
      arm: "կատու",
      groupName: "",
      isLearned: false,
      publication: 5,
    });
  });

  it("insertWord appends and never drops existing words", () => {
    const next = insertWord(list, w("dog", "շուն", 400));
    expect(next).toHaveLength(4);
    expect(next.slice(0, 3)).toEqual(list);
    expect(() => insertWord(list, w("dup", "x", 100))).toThrow();
  });

  it("updateWordIn merges and keeps unknown fields", () => {
    const withExtra = [...list, w("sun", "արև", 500, { note: "keep me" })];
    const next = updateWordIn(withExtra, 500, { isLearned: true });
    expect(next[3]).toEqual({ ...withExtra[3], isLearned: true });
    expect(next.slice(0, 3)).toEqual(list);
    expect(() => updateWordIn(list, 12345, {})).toThrow();
  });

  it("removeWordFrom removes exactly one word", () => {
    expect(removeWordFrom(list, 200).map((x) => x.publication)).toEqual([100, 300]);
    expect(() => removeWordFrom(list, 12345)).toThrow();
  });
});
