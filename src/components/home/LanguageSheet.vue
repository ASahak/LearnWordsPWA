<script setup>
import { computed, ref, watch } from "vue";
import { Check, LoaderCircle, Plus } from "@lucide/vue";
import BaseSheet from "@/components/ui/BaseSheet.vue";
import { useLibraryStore } from "@/stores/library";
import { useToast } from "@/composables/useToast";
import { LANGUAGES, languageName } from "@/lib/constants";

const open = defineModel("open", { type: Boolean, default: false });

const library = useLibraryStore();
const toast = useToast();
const busy = ref(null);
const toAdd = ref("");

const available = computed(() =>
  Object.keys(LANGUAGES).filter((code) => !library.languages.includes(code)),
);

watch(open, (isOpen) => {
  if (isOpen) {
    busy.value = null;
    toAdd.value = available.value[0] ?? "";
  }
});

async function run(code, action, message) {
  busy.value = code;
  try {
    await action(code);
    toast.success(message);
    open.value = false;
  } catch (err) {
    toast.error(err);
  } finally {
    busy.value = null;
  }
}

function switchTo(code) {
  if (code === library.lang) return (open.value = false);
  run(code, library.switchLanguage, `Switched to ${languageName(code)}`);
}

function add() {
  if (toAdd.value) run(toAdd.value, library.addLanguage, `${languageName(toAdd.value)} added`);
}
</script>

<template>
  <BaseSheet v-model:open="open" title="Languages">
    <p class="hint">Each language keeps its own words and groups.</p>
    <ul class="langs">
      <li v-for="code in library.languages" :key="code">
        <button
          type="button"
          :class="['lang', { active: code === library.lang }]"
          :disabled="Boolean(busy)"
          @click="switchTo(code)"
        >
          <span class="lang__code">{{ code }}</span>
          <span class="lang__name">{{ languageName(code) }}</span>
          <span class="lang__count"
            >{{ library.wordCounts[code] ?? 0 }}
            {{ library.wordCounts[code] === 1 ? "word" : "words" }}</span
          >
          <LoaderCircle v-if="busy === code" :size="18" class="spin" />
          <Check v-else-if="code === library.lang" :size="18" class="lang__check" />
        </button>
      </li>
    </ul>

    <div v-if="available.length" class="add">
      <label class="field__label" for="add-lang">Learn another language</label>
      <div class="add__row">
        <select id="add-lang" v-model="toAdd" class="select" :disabled="Boolean(busy)">
          <option v-for="code in available" :key="code" :value="code">
            {{ languageName(code) }}
          </option>
        </select>
        <button
          type="button"
          class="btn btn--primary"
          :disabled="!toAdd || Boolean(busy)"
          @click="add"
        >
          <LoaderCircle v-if="busy === toAdd" :size="18" class="spin" />
          <Plus v-else :size="18" />
          Add
        </button>
      </div>
    </div>
  </BaseSheet>
</template>

<style scoped>
.hint {
  margin: 0 0 12px;
  color: var(--muted);
  font-size: 14px;
}

.langs {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.lang {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: 56px;
  padding: 8px 14px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  text-align: left;
}

.lang:hover:not(:disabled) {
  background: var(--surface-hover);
}

.lang.active {
  border-color: var(--primary);
  background: var(--primary-soft);
}

.lang__code {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: var(--surface-2);
  font-size: 12px;
  font-weight: 800;
  text-transform: uppercase;
  color: var(--muted);
}

.lang.active .lang__code {
  background: var(--primary);
  color: var(--primary-ink);
}

.lang__name {
  flex: 1;
  font-weight: 650;
}

.lang__count {
  font-size: 13px;
  color: var(--muted);
}

.lang__check {
  color: var(--primary);
}

.add {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid var(--border);
}

.add__row {
  display: flex;
  gap: 8px;
}
</style>
