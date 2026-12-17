import { defineStore } from "pinia";
import { usePersistentRef } from "@/composables/usePersistentRef";

export const BLUR_SIDES = [
  { value: "translation", label: "Translation" },
  { value: "term", label: "Word" },
];

// Per-device UI preferences, kept in localStorage.
export const usePreferencesStore = defineStore("preferences", () => {
  // Blur one side of each word in the list until tapped, so the user can test recall.
  const blurEnabled = usePersistentRef("lw.blur", true, (v) => typeof v === "boolean");
  // "translation" (default) or "term" for reverse practice.
  const blurSide = usePersistentRef("lw.blurSide", "translation", (v) =>
    BLUR_SIDES.some((s) => s.value === v),
  );

  return { blurEnabled, blurSide };
});
