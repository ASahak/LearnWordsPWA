// Spaced-repetition scheduling (a simplified SM-2). Each reviewed word carries
//   review: { due, interval, ease, reps, lapses, introduced }
// where `due` and `introduced` are ms timestamps and `interval` is in days.
// Words without `review` have never been studied. A word counts as learned once
// its interval reaches LEARNED_INTERVAL, so isLearned and the schedule agree.

export const GRADES = [
  { value: "again", label: "Again", key: "1" },
  { value: "hard", label: "Hard", key: "2" },
  { value: "good", label: "Good", key: "3" },
  { value: "easy", label: "Easy", key: "4" },
];

export const NEW_PER_DAY = 10;
export const LEARNED_INTERVAL = 21;

const DAY = 86_400_000;
const RELEARN_MS = 10 * 60_000;
const START_EASE = 2.5;
const MIN_EASE = 1.3;
const MAX_EASE = 3.5;

const clampEase = (ease) => Math.min(MAX_EASE, Math.max(MIN_EASE, Math.round(ease * 100) / 100));

export function startOfDay(now) {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

const endOfDay = (now) => startOfDay(now) + DAY - 1;

export function schedule(review, grade, now = Date.now()) {
  const prev = {
    interval: 0,
    ease: START_EASE,
    reps: 0,
    lapses: 0,
    introduced: now,
    ...review,
  };
  const base = { introduced: prev.introduced };

  if (grade === "again") {
    return {
      ...base,
      due: now + RELEARN_MS,
      interval: 0,
      ease: clampEase(prev.ease - 0.2),
      reps: 0,
      lapses: prev.lapses + (prev.reps > 0 ? 1 : 0),
    };
  }

  let { interval, ease } = prev;
  if (grade === "hard") ease -= 0.15;
  if (grade === "easy") ease += 0.15;
  ease = clampEase(ease);

  if (prev.reps === 0) {
    interval = grade === "easy" ? 4 : 1;
  } else if (grade === "hard") {
    interval = Math.max(interval + 1, Math.round(interval * 1.2));
  } else if (grade === "good") {
    interval = Math.max(interval + 1, Math.round(interval * ease));
  } else if (grade === "easy") {
    interval = Math.max(interval + 2, Math.round(interval * ease * 1.3));
  } else {
    throw new Error(`Unknown grade: ${grade}`);
  }

  return {
    ...base,
    due: now + interval * DAY,
    interval,
    ease,
    reps: prev.reps + 1,
    lapses: prev.lapses,
  };
}

// The word fields to write after grading it.
export function gradeChanges(word, grade, now = Date.now()) {
  const review = schedule(word.review, grade, now);
  return { review, isLearned: review.interval >= LEARNED_INTERVAL };
}

// Keeps the schedule in step when the learner ticks or unticks "learned" by hand.
// Returns the new `review`, or null when nothing needs to change.
export function learnedReview(word, isLearned, now = Date.now()) {
  const prev = word.review;
  if (isLearned) {
    if (prev && prev.interval >= LEARNED_INTERVAL) return null;
    return {
      interval: LEARNED_INTERVAL,
      ease: prev?.ease ?? START_EASE,
      reps: Math.max(1, prev?.reps ?? 0),
      lapses: prev?.lapses ?? 0,
      introduced: prev?.introduced ?? now,
      due: now + LEARNED_INTERVAL * DAY,
    };
  }
  // Unticked: bring a studied word back into today's review.
  if (!prev) return null;
  return { ...prev, interval: 0, reps: 0, due: now };
}

export const isNew = (word) => !word.review && !word.isLearned;
export const isDue = (word, now = Date.now()) =>
  Boolean(word.review) && (word.review.due ?? 0) <= endOfDay(now);

// How many never-studied words may still be started today.
export function newSlotsLeft(words, now = Date.now()) {
  const today = startOfDay(now);
  const started = words.filter((w) => (w.review?.introduced ?? 0) >= today).length;
  return Math.max(0, NEW_PER_DAY - started);
}

// Due words first (most overdue first), then the oldest new words.
export function buildQueue(words, now = Date.now()) {
  const due = words.filter((w) => isDue(w, now)).sort((a, b) => a.review.due - b.review.due);
  const fresh = words
    .filter(isNew)
    .sort((a, b) => (a.publication ?? 0) - (b.publication ?? 0))
    .slice(0, newSlotsLeft(words, now));
  return [...due, ...fresh];
}

export function reviewSummary(words, now = Date.now()) {
  const due = words.filter((w) => isDue(w, now)).length;
  const fresh = Math.min(words.filter(isNew).length, newSlotsLeft(words, now));
  const upcoming = words
    .filter((w) => w.review && !isDue(w, now))
    .reduce((min, w) => Math.min(min, w.review.due), Infinity);
  return { due, fresh, total: due + fresh, nextDue: Number.isFinite(upcoming) ? upcoming : null };
}

// Short label for when a grade would bring the word back: "10m", "1d", "3w", "2mo".
export function formatInterval(review, grade, now = Date.now()) {
  const ms = schedule(review, grade, now).due - now;
  const days = Math.round(ms / DAY);
  if (days < 1) return `${Math.max(1, Math.round(ms / 60_000))}m`;
  if (days < 14) return `${days}d`;
  if (days < 60) return `${Math.round(days / 7)}w`;
  if (days < 365) return `${Math.round(days / 30)}mo`;
  return `${Math.round(days / 365)}y`;
}
