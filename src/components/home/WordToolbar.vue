<script setup>
import { onBeforeUnmount, onMounted, ref } from "vue";
import { ArrowDownUp, Search, Tag, X } from "@lucide/vue";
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
      <div v-if="groups.length" :class="['picker', 'picker--group', { active: group }]">
        <label class="visually-hidden" for="group-filter">Group</label>
        <Tag :size="18" class="picker__icon" aria-hidden="true" />
        <select id="group-filter" v-model="group" class="select picker__select">
          <option value="">Groups</option>
          <option v-for="name in groups" :key="name" :value="name">{{ name }}</option>
        </select>
        <span v-if="group" class="picker__dot" aria-hidden="true" />
      </div>
      <div class="picker">
        <label class="visually-hidden" for="sort-select">Sort</label>
        <ArrowDownUp :size="18" class="picker__icon" aria-hidden="true" />
        <select id="sort-select" v-model="sort" class="select picker__select">
          <option v-for="option in SORT_OPTIONS" :key="option.value" :value="option.value">
            {{ option.label }}
          </option>
        </select>
      </div>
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

/* A native <select>; on phones it collapses to an icon button. */
.picker {
  position: relative;
  flex: none;
}

.picker--group {
  flex: 0 1 auto;
  min-width: 0;
}

.picker__select {
  width: auto;
  max-width: 160px;
  min-height: 42px;
  font-size: 14px;
  font-weight: 600;
  text-overflow: ellipsis;
}

.picker.active .picker__select {
  background-color: var(--primary-soft);
  border-color: var(--primary);
  color: var(--primary);
}

.picker__icon {
  display: none;
}

/* Tells the user a filter is on even when only the icon is visible. */
.picker__dot {
  position: absolute;
  top: -3px;
  right: -3px;
  width: 12px;
  height: 12px;
  border: 2px solid var(--bg);
  border-radius: 50%;
  background: var(--danger);
  pointer-events: none;
}

/* Small phones: tabs and both pickers share one row, so the pickers become
   icon buttons. The chosen group is named in the word count below. */
@media (max-width: 420px) {
  .toolbar__row {
    gap: 6px;
  }

  .segmented button {
    font-size: 13px;
  }

  .picker__icon {
    display: block;
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    color: var(--text);
    pointer-events: none;
  }

  .picker.active .picker__icon {
    color: var(--primary);
  }

  .picker__select,
  .picker.active .picker__select {
    width: 42px;
    padding: 0;
    background-image: none;
    color: transparent;
  }

  .picker__select option {
    color: var(--text);
  }
}
</style>
