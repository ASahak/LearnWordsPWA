import { ref, watch } from "vue";

// A ref mirrored to localStorage. Storage can be unavailable (private mode),
// so every access is guarded and the ref still works in memory.
export function usePersistentRef(key, fallback, isValid = () => true) {
  let initial = fallback;
  try {
    const stored = localStorage.getItem(key);
    if (stored !== null) {
      const parsed = JSON.parse(stored);
      if (isValid(parsed)) initial = parsed;
    }
  } catch {
    /* ignore */
  }
  const value = ref(initial);
  watch(value, (v) => {
    try {
      localStorage.setItem(key, JSON.stringify(v));
    } catch {
      /* ignore */
    }
  });
  return value;
}
