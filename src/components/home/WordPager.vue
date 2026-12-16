<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { ChevronLeft, ChevronRight } from "@lucide/vue";

const page = defineModel("page", { type: Number, required: true });
const props = defineProps({
  total: { type: Number, required: true },
  pageSize: { type: Number, required: true },
});

const pageCount = computed(() => Math.max(1, Math.ceil(props.total / props.pageSize)));
const from = computed(() => (props.total ? (page.value - 1) * props.pageSize + 1 : 0));
const to = computed(() => Math.min(page.value * props.pageSize, props.total));

// Phones get fewer page buttons so the bar never overflows.
const narrow = ref(false);
let query = null;
const onChange = () => (narrow.value = query.matches);
onMounted(() => {
  query = window.matchMedia("(max-width: 480px)");
  onChange();
  query.addEventListener("change", onChange);
});
onBeforeUnmount(() => query?.removeEventListener("change", onChange));

// 1 … 4 5 6 … 20 — first, last, and the current page with its neighbours.
const items = computed(() => {
  const count = pageCount.value;
  const current = page.value;
  const siblings = narrow.value ? 0 : 1;
  const pages = new Set([1, count]);
  for (let p = current - siblings; p <= current + siblings; p++) {
    if (p >= 1 && p <= count) pages.add(p);
  }
  const sorted = [...pages].sort((a, b) => a - b);
  const result = [];
  sorted.forEach((p, i) => {
    const prev = sorted[i - 1];
    if (prev !== undefined && p - prev === 2) result.push(prev + 1);
    else if (prev !== undefined && p - prev > 2) result.push(`gap-${p}`);
    result.push(p);
  });
  return result;
});

const go = (p) => (page.value = Math.min(Math.max(1, p), pageCount.value));
</script>

<template>
  <nav class="pager" aria-label="Pages">
    <span class="pager__range">{{ from }}–{{ to }} of {{ total }}</span>
    <div v-if="pageCount > 1" class="pager__controls">
      <button
        type="button"
        class="pager__btn"
        aria-label="Previous page"
        :disabled="page === 1"
        @click="go(page - 1)"
      >
        <ChevronLeft :size="18" />
      </button>
      <template v-for="item in items" :key="item">
        <span v-if="typeof item === 'string'" class="pager__gap">…</span>
        <button
          v-else
          type="button"
          :class="['pager__btn', { active: item === page }]"
          :aria-current="item === page ? 'page' : undefined"
          @click="go(item)"
        >
          {{ item }}
        </button>
      </template>
      <button
        type="button"
        class="pager__btn"
        aria-label="Next page"
        :disabled="page === pageCount"
        @click="go(page + 1)"
      >
        <ChevronRight :size="18" />
      </button>
    </div>
  </nav>
</template>

<style scoped>
.pager {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 10px 8px 16px;
  border-top: 1px solid var(--border);
  background: var(--surface);
}

.pager__range {
  font-size: 13px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.pager__controls {
  display: flex;
  align-items: center;
  gap: 2px;
}

.pager__btn {
  display: grid;
  place-items: center;
  min-width: 34px;
  height: 34px;
  padding: 0 6px;
  border: none;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text);
  font-size: 14px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.pager__btn:hover:not(:disabled) {
  background: var(--surface-2);
}

.pager__btn:disabled {
  color: var(--faint);
  cursor: not-allowed;
}

.pager__btn.active {
  background: var(--primary);
  color: var(--primary-ink);
}

.pager__btn.active:hover {
  background: var(--primary-hover);
}

.pager__gap {
  min-width: 18px;
  text-align: center;
  color: var(--faint);
}

@media (max-width: 400px) {
  .pager__btn {
    min-width: 30px;
  }
}
</style>
