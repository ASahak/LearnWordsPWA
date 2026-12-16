const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const required = (value, message = "This field is required.") =>
  value?.toString().trim() ? "" : message;

export const email = (value) =>
  required(value, "Enter your email.") ||
  (EMAIL_RE.test(value.trim()) ? "" : "Enter a valid email.");

export const minLength = (value, length, message) =>
  (value ?? "").length >= length ? "" : message || `Use at least ${length} characters.`;

// Returns true when every message in `errors` is empty.
export const isValid = (errors) => Object.values(errors).every((m) => !m);
