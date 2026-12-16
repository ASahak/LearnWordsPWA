<script setup>
import { computed } from "vue";

const props = defineProps({
  total: { type: Number, required: true },
  learned: { type: Number, required: true },
});

const percent = computed(() => (props.total ? Math.round((props.learned / props.total) * 100) : 0));
</script>

<template>
  <section class="progress" aria-label="Your progress">
    <div class="progress__stats">
      <span
        ><strong>{{ total }}</strong> {{ total === 1 ? "word" : "words" }}</span
      >
      <span
        ><strong>{{ learned }}</strong> learned</span
      >
      <span class="progress__todo"
        ><strong>{{ total - learned }}</strong> to learn</span
      >
      <span class="progress__percent">{{ percent }}%</span>
    </div>
    <div
      class="progress__bar"
      role="progressbar"
      :aria-valuenow="percent"
      aria-valuemin="0"
      aria-valuemax="100"
      :aria-label="`${percent}% learned`"
    >
      <span :style="{ width: percent + '%' }" />
    </div>
  </section>
</template>

<style scoped>
.progress {
  padding: 12px 16px 14px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
}

.progress__stats {
  display: flex;
  align-items: baseline;
  gap: 6px 16px;
  flex-wrap: wrap;
  font-size: 14px;
  color: var(--muted);
}

.progress__stats strong {
  font-size: 18px;
  font-weight: 800;
  color: var(--text);
  font-variant-numeric: tabular-nums;
}

.progress__percent {
  margin-left: auto;
  font-weight: 700;
  color: var(--success);
}

@media (max-width: 400px) {
  .progress__todo {
    display: none;
  }
}

.progress__bar {
  height: 6px;
  margin-top: 10px;
  border-radius: 999px;
  background: var(--surface-2);
  overflow: hidden;
}

.progress__bar span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, var(--primary), var(--success));
  transition: width 0.4s ease;
}
</style>
