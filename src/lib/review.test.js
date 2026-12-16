import { describe, expect, it } from "vitest";
import {
  LEARNED_INTERVAL,
  NEW_PER_DAY,
  buildQueue,
  formatInterval,
  gradeChanges,
  learnedReview,
  reviewSummary,
  schedule,
  startOfDay,
} from "./review";

const DAY = 86_400_000;
const NOW = new Date(2026, 11, 16, 12, 0).getTime();

const w = (publication, extra = {}) => ({
  en: `word${publication}`,
  arm: "",
  publication,
  isLearned: false,
  groupName: "",
  ...extra,
});

describe("schedule", () => {
  it("starts a new word at 1 day (good) or 4 days (easy)", () => {
    expect(schedule(undefined, "good", NOW)).toMatchObject({
      interval: 1,
      reps: 1,
      due: NOW + DAY,
    });
    expect(schedule(undefined, "easy", NOW).interval).toBe(4);
    expect(schedule(undefined, "good", NOW).introduced).toBe(NOW);
  });

  it("grows the interval with each successful review", () => {
    let review;
    const intervals = [];
    for (let i = 0; i < 4; i++) {
      review = schedule(review, "good", NOW);
      intervals.push(review.interval);
    }
    expect(intervals).toEqual([1, 3, 8, 20]);
  });

  it("brings a forgotten word back in 10 minutes and counts the lapse", () => {
    const known = { interval: 20, ease: 2.5, reps: 4, lapses: 0, introduced: 1, due: NOW };
    const again = schedule(known, "again", NOW);
    expect(again).toMatchObject({ interval: 0, reps: 0, lapses: 1, ease: 2.3, introduced: 1 });
    expect(again.due).toBe(NOW + 10 * 60_000);
  });

  it("keeps ease within bounds", () => {
    let review;
    for (let i = 0; i < 20; i++) review = schedule(review, "again", NOW);
    expect(review.ease).toBe(1.3);
  });

  it("orders hard < good < easy", () => {
    const r = { interval: 10, ease: 2.5, reps: 3, lapses: 0, introduced: 1, due: NOW };
    const [hard, good, easy] = ["hard", "good", "easy"].map((g) => schedule(r, g, NOW).interval);
    expect(hard).toBeLessThan(good);
    expect(good).toBeLessThan(easy);
  });
});

describe("gradeChanges", () => {
  it("marks a word learned once its interval reaches the threshold", () => {
    const r = { interval: 10, ease: 2.5, reps: 3, lapses: 0, introduced: 1, due: NOW };
    expect(gradeChanges(w(1, { review: r }), "good", NOW).isLearned).toBe(true);
    expect(gradeChanges(w(1, { review: r, isLearned: true }), "again", NOW).isLearned).toBe(false);
  });
});

describe("learnedReview", () => {
  it("schedules a hand-ticked word for review in LEARNED_INTERVAL days", () => {
    const review = learnedReview(w(1), true, NOW);
    expect(review).toMatchObject({ interval: LEARNED_INTERVAL, due: NOW + LEARNED_INTERVAL * DAY });
  });

  it("brings an unticked word back today, and ignores never-studied words", () => {
    const r = { interval: 30, ease: 2.6, reps: 5, lapses: 1, introduced: 1, due: NOW + 9 * DAY };
    expect(learnedReview(w(1, { review: r }), false, NOW)).toMatchObject({
      interval: 0,
      reps: 0,
      due: NOW,
      ease: 2.6,
      lapses: 1,
    });
    expect(learnedReview(w(1), false, NOW)).toBeNull();
  });
});

describe("buildQueue", () => {
  const review = (due, introduced = 1) => ({
    due,
    interval: 1,
    ease: 2.5,
    reps: 1,
    lapses: 0,
    introduced,
  });

  it("puts due words first (most overdue first), then the oldest new words", () => {
    const words = [
      w(5),
      w(1, { review: review(NOW - DAY) }),
      w(2, { review: review(NOW + DAY) }), // tomorrow
      w(3, { review: review(NOW - 2 * DAY) }),
      w(4),
      w(6, { isLearned: true }), // learned before reviews existed
      w(7, { review: review(startOfDay(NOW) + DAY - 60_000) }), // later today
    ];
    expect(buildQueue(words, NOW).map((x) => x.publication)).toEqual([3, 1, 7, 4, 5]);
  });

  it(`starts at most ${NEW_PER_DAY} new words a day`, () => {
    const fresh = Array.from({ length: 30 }, (_, i) => w(100 + i));
    expect(buildQueue(fresh, NOW)).toHaveLength(NEW_PER_DAY);

    const startedToday = [0, 1, 2].map((i) => w(i, { review: review(NOW + DAY, NOW - 1000) }));
    expect(buildQueue([...startedToday, ...fresh], NOW)).toHaveLength(NEW_PER_DAY - 3);
  });

  it("summarises counts and the next due time", () => {
    const words = [
      w(1, { review: review(NOW - DAY) }),
      w(2, { review: review(NOW + 3 * DAY) }),
      w(3),
    ];
    expect(reviewSummary(words, NOW)).toEqual({
      due: 1,
      fresh: 1,
      total: 2,
      nextDue: NOW + 3 * DAY,
    });
  });
});

describe("formatInterval", () => {
  it("formats minutes, days and weeks", () => {
    expect(formatInterval(undefined, "again", NOW)).toBe("10m");
    expect(formatInterval(undefined, "good", NOW)).toBe("1d");
    const r = { interval: 10, ease: 2.5, reps: 3, lapses: 0, introduced: 1, due: NOW };
    expect(formatInterval(r, "good", NOW)).toBe("4w");
  });
});
