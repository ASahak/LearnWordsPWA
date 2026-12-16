import { reactive } from "vue";

const toasts = reactive([]);
let nextId = 1;

function dismiss(id) {
  const index = toasts.findIndex((t) => t.id === id);
  if (index !== -1) toasts.splice(index, 1);
}

// type: "info" | "success" | "error"; action: { label, onClick }
function show(message, { type = "info", action = null, duration = 4000 } = {}) {
  const id = nextId++;
  toasts.push({ id, message, type, action });
  if (toasts.length > 3) toasts.shift();
  if (duration) setTimeout(() => dismiss(id), duration);
  return id;
}

export function useToast() {
  return {
    toasts,
    dismiss,
    show,
    success: (message, opts) => show(message, { ...opts, type: "success" }),
    error: (err, opts) =>
      show(typeof err === "string" ? err : err?.message || "Something went wrong.", {
        duration: 6000,
        ...opts,
        type: "error",
      }),
  };
}
