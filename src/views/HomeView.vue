<script setup>
import { computed, nextTick, reactive, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { CloudOff, Plus, SearchX, Sparkles, Tag } from "@lucide/vue";
import AddFab from "@/components/home/AddFab.vue";
import AppHeader from "@/components/home/AppHeader.vue";
import SummaryCard from "@/components/home/SummaryCard.vue";
import WordToolbar from "@/components/home/WordToolbar.vue";
import WordList from "@/components/home/WordList.vue";
import WordPager from "@/components/home/WordPager.vue";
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

// ---- Pagination ----
const page = ref(1);
const listScroller = ref(null);
const listControls = ref(null);
const pager = ref(null);
const pageCount = computed(() => Math.max(1, Math.ceil(filtered.value.length / PAGE_SIZE)));
const visible = computed(() =>
  filtered.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE),
);

watch([query, group, status, sort, () => library.lang], () => (page.value = 1));
// Deleting the last word on the last page shouldn't leave an empty page.
watch(pageCount, (count) => {
  if (page.value > count) page.value = count;
});
watch(page, () => {
  const scroller = listScroller.value;
  if (!scroller) return;
  if (!pageScrolls()) return scroller.scrollTo({ top: 0 });
  const offset = scroller.getBoundingClientRect().top - listBounds().top;
  if (offset < 0) window.scrollBy({ top: offset });
});

// On phones the whole page scrolls (the list doesn't scroll inside its panel), with the
// filters pinned under the header and the pager pinned to the bottom of the screen.
function pageScrolls() {
  return listScroller.value && getComputedStyle(listScroller.value).overflowY === "visible";
}

// The part of the screen where list rows are actually visible.
function listBounds() {
  const top = listControls.value?.getBoundingClientRect().bottom ?? 0;
  const pagerTop = pager.value?.$el.getBoundingClientRect().top ?? Infinity;
  return { top, bottom: Math.min(window.innerHeight, pagerTop) };
}

function scrollRowIntoView(row) {
  if (!pageScrolls()) return row.scrollIntoView({ behavior: "smooth", block: "nearest" });
  const rect = row.getBoundingClientRect();
  const bounds = listBounds();
  if (rect.top < bounds.top) {
    window.scrollBy({ top: rect.top - bounds.top - 8, behavior: "smooth" });
  } else if (rect.bottom > bounds.bottom) {
    window.scrollBy({ top: rect.bottom - bounds.bottom + 8, behavior: "smooth" });
  }
}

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
  page.value = Math.floor(index / PAGE_SIZE) + 1;
  toast.success(`Added “${termOf(word, library.lang)}”`);
  await nextTick();
  const row = listScroller.value?.querySelector(`[data-word-id="${word.publication}"]`);
  if (row) scrollRowIntoView(row);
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

// Learned toggles show a spinner while saving. Once saved, the new value is held
// until the list snapshot catches up, so the checkbox never flickers back.
const learnedPending = reactive(new Set());
const learnedOverrides = reactive({});
const learnedPopped = reactive(new Set());
const POP_MS = 600;

watch(
  () => library.words,
  (words) => {
    for (const id of Object.keys(learnedOverrides)) {
      const word = words.find((w) => w.publication === Number(id));
      if (!word || Boolean(word.isLearned) === learnedOverrides[id]) delete learnedOverrides[id];
    }
  },
);

async function toggleLearned(word) {
  const id = word.publication;
  if (learnedPending.has(id)) return;
  const next = !(id in learnedOverrides ? learnedOverrides[id] : word.isLearned);
  learnedPending.add(id);
  try {
    await library.updateWord(id, { isLearned: next });
    const current = library.words.find((w) => w.publication === id);
    if (current && Boolean(current.isLearned) !== next) learnedOverrides[id] = next;
    learnedPopped.add(id);
    setTimeout(() => learnedPopped.delete(id), POP_MS);
  } catch (err) {
    toast.error(err);
  } finally {
    learnedPending.delete(id);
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
        <SummaryCard :words="library.words" :learned="library.learnedCount" />

        <div ref="listControls" class="list-controls">
          <WordToolbar
            v-model:query="query"
            v-model:status="status"
            v-model:sort="sort"
            v-model:group="group"
            :groups="library.groups"
          />

          <div class="list-head">
            <p class="count" aria-live="polite">
              <template v-if="hasFilters">
                {{ filtered.length }} of {{ library.words.length }}
                {{ library.words.length === 1 ? "word" : "words" }}
                <span v-if="group" class="count__group"
                  ><Tag :size="12" /><span>{{ group }}</span></span
                >
                <button type="button" class="link-btn" @click="clearFilters">Clear filters</button>
              </template>
              <template v-else>
                {{ library.words.length }} {{ library.words.length === 1 ? "word" : "words" }}
              </template>
            </p>
            <button type="button" class="btn btn--primary btn--sm add-btn" @click="openAdd">
              <Plus :size="18" :stroke-width="2.5" /> Add word
            </button>
          </div>
        </div>

        <section class="panel">
          <div ref="listScroller" class="panel__scroll">
            <div v-if="!filtered.length" class="empty empty--compact">
              <SearchX :size="32" />
              <h2>No matching words</h2>
              <p v-if="query">Nothing matches “{{ query }}”.</p>
              <button type="button" class="btn btn--ghost" @click="clearFilters">
                Clear filters
              </button>
            </div>
            <WordList
              v-else
              :words="visible"
              :lang="library.lang"
              :highlight-id="library.highlightId"
              :learned-overrides="learnedOverrides"
              :learned-pending="learnedPending"
              :learned-popped="learnedPopped"
              @open="openEdit"
              @toggle-learned="toggleLearned"
            />
          </div>
          <WordPager
            v-if="filtered.length"
            ref="pager"
            v-model:page="page"
            class="pager-bar"
            :total="filtered.length"
            :page-size="PAGE_SIZE"
          />
        </section>

        <div class="fab-slot">
          <AddFab @click="openAdd" />
        </div>
      </template>
    </main>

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
/* On larger screens the page itself never scrolls: header, summary and filters
   stay put and only the word list scrolls inside its panel. */
.home {
  display: flex;
  flex-direction: column;
  height: 100dvh;
  overflow: hidden;
}

.main {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-top: 14px;
  padding-bottom: calc(14px + env(safe-area-inset-bottom));
}

.main > * {
  flex: none;
}

.list-controls {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.list-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: -2px;
}

.count {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 10px;
  margin: 0 4px;
  font-size: 13px;
  color: var(--muted);
}

.count__group {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  max-width: 50%;
  padding: 1px 8px;
  border-radius: 999px;
  background: var(--primary-soft);
  color: var(--primary);
  font-weight: 600;
  white-space: nowrap;
}

.count__group svg {
  flex: none;
}

.count__group span {
  overflow: hidden;
  text-overflow: ellipsis;
}

.add-btn {
  flex: none;
  gap: 6px;
}

.main > .panel {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  overflow: hidden;
}

.panel__scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
}

/* Phones, or too short for a fixed top area (e.g. landscape): the whole page
   scrolls so the list gets most of the screen. The summary scrolls away, the
   filters stay pinned under the header and the pager to the bottom. */
@media (max-width: 639px), (max-height: 560px) {
  .home {
    height: auto;
    min-height: 100dvh;
    overflow: visible;
  }

  .main {
    gap: 10px;
    padding-top: 12px;
  }

  .list-controls {
    position: sticky;
    top: calc(60px + env(safe-area-inset-top));
    z-index: 10;
    gap: 8px;
    margin: -10px -16px 0;
    padding: 10px 16px 6px;
    background: var(--bg);
  }

  .main > .panel {
    flex: none;
    overflow: clip;
  }

  .panel__scroll {
    overflow: visible;
  }

  .pager-bar {
    position: sticky;
    bottom: 0;
    z-index: 5;
    padding-bottom: calc(8px + env(safe-area-inset-bottom));
  }
}

.fab-slot {
  display: none;
}

/* Phones: "Add word" becomes a floating button. */
@media (max-width: 639px) {
  .add-btn {
    display: none;
  }

  .fab-slot {
    display: contents;
  }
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
  border: none;
  background: transparent;
  padding: 28px 20px;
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
  height: 64px;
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
