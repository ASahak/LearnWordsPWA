export const DEFAULT_LANG = "en";

// Codes are stored in Firestore — never rename an existing key.
export const LANGUAGES = {
  en: "English",
  uk: "Ukrainian",
  fr: "French",
  de: "German",
  ru: "Russian",
  es: "Spanish",
  cn: "Chinese",
  it: "Italian",
};

// Every word stores its translation under this field.
export const TRANSLATION_KEY = "arm";
export const TRANSLATION_LABEL = "Armenian";

export const STATUS_FILTERS = [
  { value: "all", label: "All" },
  { value: "learning", label: "Learning" },
  { value: "learned", label: "Learned" },
];

export const SORT_OPTIONS = [
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
  { value: "a-z", label: "A → Z" },
  { value: "z-a", label: "Z → A" },
];

export const PAGE_SIZE = 25;

export const languageName = (code) => LANGUAGES[code] || code?.toUpperCase() || "";
