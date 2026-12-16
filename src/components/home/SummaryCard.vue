<script setup>
// Daily review and overall progress in one compact card.
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { Brain, CircleCheckBig } from "@lucide/vue";
import { reviewSummary } from "@/lib/review";

const props = defineProps({
  words: { type: Array, required: true },
  learned: { type: Number, required: true },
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

const total = computed(() => props.words.length);
const percent = computed(() => (total.value ? Math.round((props.learned / total.value) * 100) : 0));
</script>

<template>
  <section class="summary" :class="{ 'summary--done': !summary.total }">
    <div class="summary__review">
      <span class="summary__icon">
        <Brain v-if="summary.total" :size="20" />
        <CircleCheckBig v-else :size="20" />
      </span>
      <div class="summary__text">
        <h2>Daily review</h2>
        <p v-if="summary.total">{{ detail }}</p>
        <p v-else>All caught up for today</p>
      </div>
      <RouterLink
        v-if="summary.total"
        :to="{ name: 'review' }"
        class="btn btn--primary btn--sm summary__start"
      >
        Start
      </RouterLink>
    </div>

    <div class="summary__progress" aria-label="Your progress">
      <div
        class="summary__bar"
        role="progressbar"
        :aria-valuenow="percent"
        aria-valuemin="0"
        aria-valuemax="100"
        :aria-label="`${percent}% learned`"
      >
        <span :style="{ width: percent + '%' }" />
      </div>
      <span class="summary__stats">
        <strong>{{ learned }}</strong> of {{ total }} learned ·
        <strong class="summary__percent">{{ percent }}%</strong>
      </span>
    </div>
  </section>
</template>

<style scoped>
.summary {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px 14px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
}

.summary__review {
  display: flex;
  align-items: center;
  gap: 12px;
}

.summary__icon {
  display: grid;
  place-items: center;
  flex: none;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--primary);
  color: var(--primary-ink);
}

.summary--done .summary__icon {
  background: var(--success-soft);
  color: var(--success);
}

.summary__text {
  flex: 1;
  min-width: 0;
}

.summary__text h2 {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
}

.summary__text p {
  margin: 0;
  font-size: 13px;
  color: var(--muted);
}

.summary__start {
  flex: none;
  padding: 0 18px;
}

.summary__start:hover {
  text-decoration: none;
}

.summary__progress {
  display: flex;
  align-items: center;
  gap: 12px;
}

.summary__bar {
  flex: 1;
  height: 6px;
  border-radius: 999px;
  background: var(--surface-2);
  overflow: hidden;
}

.summary__bar span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, var(--primary), var(--success));
  transition: width 0.4s ease;
}

.summary__stats {
  flex: none;
  font-size: 13px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.summary__stats strong {
  color: var(--text);
  font-weight: 700;
}

.summary__stats .summary__percent {
  color: var(--success);
}
</style>
