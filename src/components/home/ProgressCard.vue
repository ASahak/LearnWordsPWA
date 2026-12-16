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
      <div>
        <span class="progress__value">{{ total }}</span>
        <span class="progress__label">{{ total === 1 ? "word" : "words" }}</span>
      </div>
      <div>
        <span class="progress__value">{{ learned }}</span>
        <span class="progress__label">learned</span>
      </div>
      <div>
        <span class="progress__value">{{ total - learned }}</span>
        <span class="progress__label">to learn</span>
      </div>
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
    <p class="progress__caption">{{ percent }}% of your words learned</p>
  </section>
</template>

<style scoped>
.progress {
  padding: 18px 20px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
}

.progress__stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.progress__stats > div {
  display: flex;
  flex-direction: column;
}

.progress__value {
  font-size: 24px;
  font-weight: 800;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
}

.progress__label {
  font-size: 13px;
  color: var(--muted);
}

.progress__bar {
  height: 8px;
  margin-top: 14px;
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

.progress__caption {
  margin: 8px 0 0;
  font-size: 13px;
  color: var(--muted);
}
</style>
