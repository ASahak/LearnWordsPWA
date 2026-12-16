<script setup>
import { computed, nextTick, reactive, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { CloudOff, Plus, SearchX, Sparkles } from "@lucide/vue";
import AppHeader from "@/components/home/AppHeader.vue";
import ProgressCard from "@/components/home/ProgressCard.vue";
import WordToolbar from "@/components/home/WordToolbar.vue";
import WordList from "@/components/home/WordList.vue";
import WordSheet from "@/components/home/WordSheet.vue";
import LanguageSheet from "@/components/home/LanguageSheet.vue";
import AccountSheet from "@/components/home/AccountSheet.vue";
import { useAuthStore } from "@/stores/auth";
import { useLibraryStore } from "@/stores/library";
import { useToast } from "@/composables/useToast";
import { usePersistentRef } from "@/composables/usePersistentRef";
import { PAGE_SIZE, SORT_OPTIONS, STATUS_FILTERS } from "@/lib/constants";
import { filterWords, termOf } from "@/lib/words";

const auth = useAuthStore();
const library = useLibraryStore();
const toast = useToast();
const route = useRoute();
const router = useRouter();

// ---- Filters ----
const query = ref("");
const group = ref("");
const status = usePersistentRef("lw.status", "all", (v) =>
  STATUS_FILTERS.some((o) => o.value === v),
);
const sort = usePersistentRef("lw.sort", "newest", (v) => SORT_OPTIONS.some((o) => o.value === v));
const hasFilters = computed(() => Boolean(query.value || group.value || status.value !== "all"));

function clearFilters() {
  query.value = "";
  group.value = "";
  status.value = "all";
}

// A group filter from another language (or a group that no longer exists) shows nothing.
watch(
  () => library.groups,
  (groups) => {
    if (group.value && !groups.includes(group.value)) group.value = "";
  },
);

const filtered = computed(() =>
  filterWords(library.words, {
    lang: library.lang,
    status: status.value,
    group: group.value,
    query: query.value,
    sort: sort.value,
  }),
);

const limit = ref(PAGE_SIZE);
watch([query, group, status, sort, () => library.lang], () => (limit.value = PAGE_SIZE));
const visible = computed(() => filtered.value.slice(0, limit.value));

// ---- Sheets ----
const sheets = reactive({ word: false, languages: false, account: false });
const editing = ref(null);

function openAdd() {
  editing.value = null;
  sheets.word = true;
}

function openEdit(word) {
  editing.value = word;
  sheets.word = true;
}

// /add-word from the old app redirects here with ?add=1
watch(
  () => route.query.add,
  (add) => {
    if (add) {
      openAdd();
      router.replace({ query: {} });
    }
  },
  { immediate: true },
);

// ---- Word events ----
async function revealWord(word) {
  const index = filtered.value.findIndex((w) => w.publication === word.publication);
  if (index === -1) {
    toast.show(`Added “${termOf(word, library.lang)}”. It's hidden by your filters.`, {
      action: { label: "Show", onClick: clearFilters },
    });
    return;
  }
  if (index >= limit.value) limit.value = index + 1;
  toast.success(`Added “${termOf(word, library.lang)}”`);
  await nextTick();
  document
    .querySelector(`[data-word-id="${word.publication}"]`)
    ?.scrollIntoView({ behavior: "smooth", block: "center" });
}

function onAdded(word) {
  // The snapshot listener may deliver the new word a moment after the write resolves.
  const present = () => library.words.some((w) => w.publication === word.publication);
  if (present()) return revealWord(word);
  const stop = watch(
    () => library.words,
    () => {
      if (!present()) return;
      stop();
      revealWord(word);
    },
  );
  setTimeout(stop, 5000);
}

function onDeleted(word) {
  if (!word) return;
  const lang = library.lang;
  toast.show(`Deleted “${termOf(word, lang)}”`, {
    duration: 6000,
    action: {
      label: "Undo",
      onClick: () => library.restoreWord(word, lang).catch((err) => toast.error(err)),
    },
  });
}

// Optimistic learned toggles: id -> value until the server confirms.
const learnedOverrides = reactive({});
async function toggleLearned(word) {
  const id = word.publication;
  if (id in learnedOverrides) return;
  const next = !word.isLearned;
  learnedOverrides[id] = next;
  try {
    await library.updateWord(id, { isLearned: next });
  } catch (err) {
    toast.error(err);
  } finally {
    delete learnedOverrides[id];
  }
}
</script>

<template>
  <div class="home">
    <AppHeader
      :lang="library.lang"
      :initials="auth.initials"
      @open-languages="sheets.languages = true"
      @open-account="sheets.account = true"
    />

    <main class="container main">
      <!-- Loading -->
      <div
        v-if="library.status === 'loading' || library.status === 'idle'"
        class="skeleton"
        aria-busy="true"
      >
        <div class="skeleton__card" />
        <div class="skeleton__bar" />
        <div v-for="n in 6" :key="n" class="skeleton__row" />
      </div>

      <!-- Error -->
      <div v-else-if="library.status === 'error'" class="empty">
        <CloudOff :size="40" />
        <h2>Couldn't load your words</h2>
        <p>{{ library.error }}</p>
        <button type="button" class="btn btn--primary" @click="library.retry()">Try again</button>
      </div>

      <!-- First run -->
      <div v-else-if="!library.words.length" class="empty">
        <Sparkles :size="40" />
        <h2>Start your word list</h2>
        <p>Add a word and its translation. You can group them and mark them as learned.</p>
        <button type="button" class="btn btn--primary" @click="openAdd">
          <Plus :size="18" /> Add your first word
        </button>
      </div>

      <template v-else>
        <ProgressCard :total="library.words.length" :learned="library.learnedCount" />

        <WordToolbar
          v-model:query="query"
          v-model:status="status"
          v-model:sort="sort"
          v-model:group="group"
          :groups="library.groups"
          class="toolbar"
        />

        <p class="count" aria-live="polite">
          <template v-if="hasFilters">
            {{ filtered.length }} of {{ library.words.length }} words
            <button type="button" class="link-btn" @click="clearFilters">Clear filters</button>
          </template>
          <template v-else>{{ library.words.length }} words</template>
        </p>

        <div v-if="!filtered.length" class="empty empty--compact">
          <SearchX :size="32" />
          <h2>No matching words</h2>
          <p v-if="query">Nothing matches “{{ query }}”.</p>
          <button type="button" class="btn btn--ghost" @click="clearFilters">Clear filters</button>
        </div>

        <WordList
          v-else
          :words="visible"
          :lang="library.lang"
          :highlight-id="library.highlightId"
          :learned-overrides="learnedOverrides"
          @open="openEdit"
          @toggle-learned="toggleLearned"
        />

        <button
          v-if="filtered.length > visible.length"
          type="button"
          class="btn btn--ghost btn--block more"
          @click="limit += PAGE_SIZE"
        >
          Show more ({{ filtered.length - visible.length }} left)
        </button>
      </template>
    </main>

    <button
      v-if="library.status === 'ready'"
      type="button"
      class="fab"
      aria-label="Add word"
      @click="openAdd"
    >
      <Plus :size="22" :stroke-width="2.5" />
      <span>Add word</span>
    </button>

    <WordSheet
      v-model:open="sheets.word"
      v-model:word="editing"
      @added="onAdded"
      @deleted="onDeleted"
    />
    <LanguageSheet v-model:open="sheets.languages" />
    <AccountSheet v-model:open="sheets.account" />
  </div>
</template>

<style scoped>
.home {
  min-height: 100dvh;
}

.main {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding-top: 18px;
  padding-bottom: calc(110px + env(safe-area-inset-bottom));
}

.toolbar {
  margin-top: 4px;
}

.count {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0 4px -4px;
  font-size: 13px;
  color: var(--muted);
}

.link-btn {
  padding: 0;
  border: none;
  background: none;
  color: var(--primary);
  font-size: 13px;
  font-weight: 700;
}

.link-btn:hover {
  text-decoration: underline;
}

.more {
  margin-top: 2px;
}

.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  margin-top: 40px;
  padding: 36px 24px;
  text-align: center;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
}

.empty > svg {
  color: var(--primary);
}

.empty h2 {
  margin: 8px 0 0;
  font-size: 20px;
}

.empty p {
  margin: 0 0 12px;
  max-width: 340px;
  color: var(--muted);
}

.empty--compact {
  margin-top: 0;
  padding: 28px 20px;
}

.fab {
  position: fixed;
  right: max(16px, calc((100vw - var(--container)) / 2 + 16px));
  bottom: calc(20px + env(safe-area-inset-bottom));
  z-index: 30;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 56px;
  padding: 0 22px 0 18px;
  border: none;
  border-radius: 999px;
  background: var(--primary);
  color: var(--primary-ink);
  font-size: 16px;
  font-weight: 700;
  box-shadow:
    0 8px 24px color-mix(in srgb, var(--primary) 40%, transparent),
    var(--shadow);
  transition:
    transform 0.15s,
    background 0.15s;
}

.fab:hover {
  background: var(--primary-hover);
}

.fab:active {
  transform: scale(0.96);
}

.skeleton {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.skeleton > div {
  border-radius: var(--radius);
  background: linear-gradient(90deg, var(--surface-2), var(--surface), var(--surface-2));
  background-size: 200% 100%;
  animation: shimmer 1.2s ease-in-out infinite;
}

.skeleton__card {
  height: 118px;
  border-radius: var(--radius-lg) !important;
}

.skeleton__bar {
  height: 46px;
  margin-bottom: 8px;
  border-radius: 999px !important;
}

.skeleton__row {
  height: 58px;
}

@keyframes shimmer {
  to {
    background-position: -200% 0;
  }
}
</style>
