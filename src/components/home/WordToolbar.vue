<script setup>
import { onBeforeUnmount, onMounted, ref } from "vue";
import { Search, X } from "@lucide/vue";
import { SORT_OPTIONS, STATUS_FILTERS } from "@/lib/constants";

const query = defineModel("query", { type: String, default: "" });
const status = defineModel("status", { type: String, default: "all" });
const sort = defineModel("sort", { type: String, default: "newest" });
const group = defineModel("group", { type: String, default: "" });
defineProps({ groups: { type: Array, default: () => [] } });

const searchInput = ref(null);

// "/" focuses search, like most web apps.
function onKeydown(event) {
  const target = event.target;
  const typing = target.closest?.("input, textarea, select, [contenteditable], dialog");
  if (event.key === "/" && !typing) {
    event.preventDefault();
    searchInput.value?.focus();
  }
}

onMounted(() => window.addEventListener("keydown", onKeydown));
onBeforeUnmount(() => window.removeEventListener("keydown", onKeydown));
</script>

<template>
  <div class="toolbar">
    <div class="search">
      <Search :size="18" class="search__icon" />
      <input
        ref="searchInput"
        v-model="query"
        class="input search__input"
        type="search"
        placeholder="Search words or translations"
        aria-label="Search words"
        enterkeyhint="search"
        @keydown.esc="query = ''"
      />
      <button
        v-if="query"
        class="icon-btn search__clear"
        type="button"
        aria-label="Clear search"
        @click="query = ''"
      >
        <X :size="16" />
      </button>
    </div>

    <div class="toolbar__row">
      <div class="segmented" role="radiogroup" aria-label="Show">
        <button
          v-for="option in STATUS_FILTERS"
          :key="option.value"
          type="button"
          role="radio"
          :aria-checked="status === option.value"
          :class="{ active: status === option.value }"
          @click="status = option.value"
        >
          {{ option.label }}
        </button>
      </div>
      <label class="visually-hidden" for="sort-select">Sort</label>
      <select id="sort-select" v-model="sort" class="select sort">
        <option v-for="option in SORT_OPTIONS" :key="option.value" :value="option.value">
          {{ option.label }}
        </option>
      </select>
    </div>

    <div v-if="groups.length" class="chips" role="radiogroup" aria-label="Group">
      <button
        type="button"
        role="radio"
        :aria-checked="!group"
        :class="['chip', { active: !group }]"
        @click="group = ''"
      >
        All groups
      </button>
      <button
        v-for="name in groups"
        :key="name"
        type="button"
        role="radio"
        :aria-checked="group === name"
        :class="['chip', { active: group === name }]"
        @click="group = group === name ? '' : name"
      >
        {{ name }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.toolbar {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.search {
  position: relative;
}

.search__icon {
  position: absolute;
  left: 14px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--faint);
  pointer-events: none;
}

.search__input {
  padding-left: 42px;
  padding-right: 44px;
  border-radius: 999px;
}

.search__input::-webkit-search-cancel-button {
  display: none;
}

.search__clear {
  position: absolute;
  right: 4px;
  top: 50%;
  transform: translateY(-50%);
  width: 36px;
  height: 36px;
}

.toolbar__row {
  display: flex;
  gap: 8px;
  align-items: center;
}

.segmented {
  display: flex;
  flex: 1;
  padding: 3px;
  background: var(--surface-2);
  border-radius: var(--radius);
}

.segmented button {
  flex: 1;
  min-height: 36px;
  border: none;
  border-radius: 9px;
  background: transparent;
  color: var(--muted);
  font-size: 14px;
  font-weight: 600;
  transition:
    background 0.15s,
    color 0.15s;
}

.segmented button.active {
  background: var(--surface);
  color: var(--text);
  box-shadow: var(--shadow-sm);
}

.sort {
  width: auto;
  min-height: 42px;
  font-size: 14px;
  font-weight: 600;
  flex: none;
}

.chips {
  display: flex;
  gap: 6px;
  overflow-x: auto;
  scrollbar-width: none;
  margin: 0 -16px;
  padding: 0 16px 2px;
}

.chips::-webkit-scrollbar {
  display: none;
}

.chip {
  flex: none;
  height: 32px;
  padding: 0 12px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: var(--surface);
  color: var(--muted);
  font-size: 13px;
  font-weight: 600;
}

.chip:hover {
  color: var(--text);
}

.chip.active {
  background: var(--primary-soft);
  border-color: var(--primary);
  color: var(--primary);
}
</style>
