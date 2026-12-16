<script setup>
import { onBeforeUnmount, ref } from "vue";
import { BookOpen, LoaderCircle } from "@lucide/vue";
import { lookupDefinitions } from "@/lib/dictionary";

const props = defineProps({
  term: { type: String, required: true },
  lang: { type: String, required: true },
});

const state = ref("idle"); // idle | loading | done | error
const results = ref([]);
const error = ref("");
let controller = null;

async function load() {
  controller?.abort();
  controller = new AbortController();
  state.value = "loading";
  try {
    results.value = await lookupDefinitions(props.term, props.lang, { signal: controller.signal });
    state.value = "done";
  } catch (err) {
    if (err.name === "AbortError") return;
    error.value = navigator.onLine ? err.message : "You're offline.";
    state.value = "error";
  }
}

onBeforeUnmount(() => controller?.abort());
</script>

<template>
  <section class="examples">
    <button v-if="state === 'idle'" type="button" class="btn btn--ghost btn--sm" @click="load">
      <BookOpen :size="16" /> Show definitions &amp; examples
    </button>

    <p v-else-if="state === 'loading'" class="examples__status">
      <LoaderCircle :size="16" class="spin" /> Looking up “{{ term }}”…
    </p>

    <p v-else-if="state === 'error'" class="examples__status">
      {{ error }}
      <button type="button" class="btn btn--ghost btn--sm" @click="load">Try again</button>
    </p>

    <template v-else>
      <div v-for="result in results" :key="result.word" class="examples__word">
        <h3 v-if="results.length > 1">{{ result.word }}</h3>
        <p v-if="!result.meanings.length" class="examples__status">
          No definitions found for “{{ result.word }}”.
        </p>
        <ol v-else>
          <li v-for="(m, i) in result.meanings.slice(0, 8)" :key="i">
            <em class="pos">{{ m.partOfSpeech }}</em>
            {{ m.definition }}
            <q v-if="m.example">{{ m.example }}</q>
            <span v-if="m.example && m.exampleTranslation" class="translation">
              {{ m.exampleTranslation }}
            </span>
          </li>
        </ol>
      </div>
    </template>
  </section>
</template>

<style scoped>
.examples {
  padding: 12px;
  border-radius: var(--radius);
  background: var(--surface-2);
}

.examples__status {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin: 0;
  font-size: 14px;
  color: var(--muted);
}

.examples__word + .examples__word {
  margin-top: 12px;
}

h3 {
  margin: 0 0 6px;
  font-size: 15px;
}

ol {
  margin: 0;
  padding-left: 20px;
  font-size: 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.pos {
  display: inline-block;
  margin-right: 4px;
  color: var(--primary);
  font-size: 12px;
  font-weight: 600;
}

q {
  display: block;
  margin-top: 2px;
  color: var(--muted);
  font-style: italic;
}

.translation {
  display: block;
  color: var(--faint);
  font-size: 13px;
}
</style>
