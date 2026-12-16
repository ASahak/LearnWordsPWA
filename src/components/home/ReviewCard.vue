<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { Brain, CircleCheckBig } from "@lucide/vue";
import { reviewSummary } from "@/lib/review";

const props = defineProps({
  words: { type: Array, required: true },
});

// Re-check what's due when the app comes back to the foreground (e.g. the next morning).
const now = ref(Date.now());
const refresh = () => {
  if (document.visibilityState === "visible") now.value = Date.now();
};
onMounted(() => document.addEventListener("visibilitychange", refresh));
onBeforeUnmount(() => document.removeEventListener("visibilitychange", refresh));

const summary = computed(() => reviewSummary(props.words, now.value));
const detail = computed(() => {
  const { due, fresh } = summary.value;
  const parts = [];
  if (due) parts.push(`${due} to review`);
  if (fresh) parts.push(`${fresh} new`);
  return parts.join(" · ");
});
</script>

<template>
  <section class="review-card" :class="{ 'review-card--done': !summary.total }">
    <span class="review-card__icon">
      <Brain v-if="summary.total" :size="22" />
      <CircleCheckBig v-else :size="22" />
    </span>
    <div class="review-card__text">
      <h2>Daily review</h2>
      <p v-if="summary.total">{{ detail }}</p>
      <p v-else>All caught up for today</p>
    </div>
    <RouterLink
      v-if="summary.total"
      :to="{ name: 'review' }"
      class="btn btn--primary btn--sm review-card__start"
    >
      Start
    </RouterLink>
  </section>
</template>

<style scoped>
.review-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  background: var(--primary-soft);
  border: 1px solid color-mix(in srgb, var(--primary) 25%, transparent);
  border-radius: var(--radius-lg);
}

.review-card--done {
  background: var(--surface);
  border-color: var(--border);
}

.review-card__icon {
  display: grid;
  place-items: center;
  flex: none;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: var(--primary);
  color: var(--primary-ink);
}

.review-card--done .review-card__icon {
  background: var(--success-soft);
  color: var(--success);
}

.review-card__text {
  flex: 1;
  min-width: 0;
}

.review-card__text h2 {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
}

.review-card__text p {
  margin: 0;
  font-size: 13px;
  color: var(--muted);
}

.review-card__start {
  flex: none;
  padding: 0 18px;
}

.review-card__start:hover {
  text-decoration: none;
}
</style>
