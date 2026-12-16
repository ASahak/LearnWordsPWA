<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { CircleCheckBig, CloudOff, LoaderCircle, Tag, X } from "@lucide/vue";
import { useLibraryStore } from "@/stores/library";
import { useToast } from "@/composables/useToast";
import SpeakButton from "@/components/ui/SpeakButton.vue";
import { GRADES, buildQueue, formatInterval, reviewSummary } from "@/lib/review";
import { termOf, translationOf } from "@/lib/words";

const library = useLibraryStore();
const toast = useToast();
const router = useRouter();

// The session is fixed when it starts: a list of word ids in one language.
// Words are read live from the store so edits and grades show up immediately.
const code = ref(null);
const queue = ref([]);
const index = ref(0);
const revealed = ref(false);
const answered = ref(new Set());
const started = ref(false);

function start() {
  code.value = library.lang;
  queue.value = buildQueue(library.words).map((w) => w.publication);
  index.value = 0;
  revealed.value = false;
  answered.value = new Set();
  started.value = true;
}

watch(
  () => library.status,
  (status) => {
    if (status === "ready" && !started.value) start();
  },
  { immediate: true },
);

const byId = computed(() => new Map(library.words.map((w) => [w.publication, w])));
const current = computed(() => byId.value.get(queue.value[index.value]) ?? null);
const finished = computed(() => started.value && index.value >= queue.value.length);
const progress = computed(() =>
  queue.value.length ? Math.round((index.value / queue.value.length) * 100) : 0,
);

// A word deleted on another device mid-session is skipped.
watch(current, (word) => {
  if (!word && !finished.value && started.value) index.value++;
});

const gradeButtons = computed(() =>
  GRADES.map((g) => ({ ...g, hint: formatInterval(current.value?.review, g.value) })),
);

function reveal() {
  if (current.value) revealed.value = true;
}

function grade(value) {
  const word = current.value;
  if (!word || !revealed.value) return;
  library.reviewWord(code.value, word.publication, value).catch((err) => toast.error(err));
  answered.value.add(word.publication);
  // Forgotten words come back at the end of this session.
  if (value === "again") queue.value.push(word.publication);
  revealed.value = false;
  index.value++;
}

const leave = () => router.push({ name: "home" });

function onKey(event) {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.target.closest?.("input, textarea, select, [contenteditable]")) return;
  if (event.key === "Escape") return leave();
  if (!current.value) return;
  if (!revealed.value && (event.key === " " || event.key === "Enter")) {
    event.preventDefault();
    reveal();
    return;
  }
  const match = revealed.value && GRADES.find((g) => g.key === event.key);
  if (match) grade(match.value);
}

onMounted(() => window.addEventListener("keydown", onKey));
onBeforeUnmount(() => window.removeEventListener("keydown", onKey));

const nextDueLabel = computed(() => {
  const next = reviewSummary(library.words).nextDue;
  if (!next) return "";
  return new Date(next).toLocaleDateString(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
});
</script>

<template>
  <div class="review">
    <header class="review__header">
      <div class="container review__bar">
        <button type="button" class="icon-btn" aria-label="Close review" @click="leave">
          <X :size="22" />
        </button>
        <div
          class="review__progress"
          role="progressbar"
          :aria-valuenow="progress"
          aria-valuemin="0"
          aria-valuemax="100"
          aria-label="Review progress"
        >
          <span :style="{ width: (finished ? 100 : progress) + '%' }" />
        </div>
        <span class="review__count">
          {{ Math.min(index + (finished ? 0 : 1), queue.length) }} / {{ queue.length }}
        </span>
      </div>
    </header>

    <main class="container review__main">
      <!-- Loading -->
      <div v-if="!started && library.status !== 'error'" class="state" aria-busy="true">
        <LoaderCircle :size="32" class="spin" />
      </div>

      <!-- Error -->
      <div v-else-if="!started" class="state">
        <CloudOff :size="40" />
        <h2>Couldn't load your words</h2>
        <p>{{ library.error }}</p>
        <button type="button" class="btn btn--primary" @click="library.retry()">Try again</button>
      </div>

      <!-- Nothing to do -->
      <div v-else-if="!queue.length" class="state">
        <CircleCheckBig :size="44" class="state__icon" />
        <h2>You're all caught up</h2>
        <p v-if="!library.words.length">Add some words first, then come back to practise them.</p>
        <p v-else-if="nextDueLabel">Your next review is on {{ nextDueLabel }}.</p>
        <p v-else>Every word is marked as learned. Add new words to keep going.</p>
        <button type="button" class="btn btn--primary" @click="leave">Back to my words</button>
      </div>

      <!-- Done -->
      <div v-else-if="finished" class="state">
        <CircleCheckBig :size="44" class="state__icon" />
        <h2>Review complete!</h2>
        <p>
          You practised <strong>{{ answered.size }}</strong>
          {{ answered.size === 1 ? "word" : "words" }} today.
          <template v-if="nextDueLabel"> Next review: {{ nextDueLabel }}.</template>
        </p>
        <button type="button" class="btn btn--primary" @click="leave">Back to my words</button>
      </div>

      <!-- Card -->
      <template v-else-if="current">
        <section class="card" :class="{ 'card--revealed': revealed }" aria-live="polite">
          <div class="card__meta">
            <span v-if="!current.review" class="badge">New</span>
            <span v-if="current.groupName" class="card__group">
              <Tag :size="12" />{{ current.groupName }}
            </span>
          </div>
          <p class="card__term" :lang="code">{{ termOf(current, code) }}</p>
          <SpeakButton :text="termOf(current, code)" :lang="code" :size="22" />
          <template v-if="revealed">
            <hr class="card__divider" />
            <p class="card__answer">{{ translationOf(current) || "—" }}</p>
          </template>
          <p v-else class="card__prompt">Do you remember what it means?</p>
        </section>

        <div class="actions">
          <button
            v-if="!revealed"
            type="button"
            class="btn btn--primary btn--block reveal"
            @click="reveal"
          >
            Show answer
          </button>
          <div v-else class="grades">
            <button
              v-for="g in gradeButtons"
              :key="g.value"
              type="button"
              :class="['grade', `grade--${g.value}`]"
              :aria-keyshortcuts="g.key"
              @click="grade(g.value)"
            >
              <span class="grade__label">{{ g.label }}</span>
              <span class="grade__hint">{{ g.hint }}</span>
            </button>
          </div>
        </div>
      </template>
    </main>
  </div>
</template>

<style scoped>
.review {
  display: flex;
  flex-direction: column;
  min-height: 100dvh;
}

.review__header {
  padding-top: env(safe-area-inset-top);
  border-bottom: 1px solid var(--border);
  background: var(--bg);
}

.review__bar {
  display: flex;
  align-items: center;
  gap: 12px;
  height: 60px;
}

.review__bar .icon-btn {
  margin-left: -8px;
}

.review__progress {
  flex: 1;
  height: 8px;
  border-radius: 999px;
  background: var(--surface-2);
  overflow: hidden;
}

.review__progress span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, var(--primary), var(--success));
  transition: width 0.3s ease;
}

.review__count {
  min-width: 48px;
  text-align: right;
  font-size: 14px;
  font-weight: 700;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.review__main {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding-top: 20px;
  padding-bottom: calc(16px + env(safe-area-inset-bottom));
}

.card {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 260px;
  padding: 28px 20px;
  text-align: center;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
}

.card__meta {
  display: flex;
  gap: 8px;
  min-height: 22px;
}

.badge {
  padding: 2px 10px;
  border-radius: 999px;
  background: var(--primary-soft);
  color: var(--primary);
  font-size: 12px;
  font-weight: 700;
}

.card__group {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  font-weight: 600;
  color: var(--muted);
}

.card__term {
  margin: 0;
  font-size: clamp(28px, 8vw, 40px);
  font-weight: 800;
  line-height: 1.2;
  overflow-wrap: anywhere;
}

.card__prompt {
  margin: 4px 0 0;
  color: var(--muted);
}

.card__divider {
  width: 64px;
  margin: 8px 0;
  border: none;
  border-top: 2px solid var(--border);
}

.card__answer {
  margin: 0;
  font-size: clamp(22px, 6vw, 30px);
  font-weight: 700;
  color: var(--primary);
  overflow-wrap: anywhere;
  animation: fade-in 0.2s ease;
}

@keyframes fade-in {
  from {
    opacity: 0;
    transform: translateY(4px);
  }
}

.actions {
  min-height: 60px;
}

.reveal {
  min-height: 56px;
  font-size: 16px;
}

.grades {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}

.grade {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  min-height: 56px;
  padding: 6px 4px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  transition:
    background 0.15s,
    transform 0.1s;
}

.grade:active {
  transform: scale(0.97);
}

.grade__label {
  font-size: 15px;
  font-weight: 700;
}

.grade__hint {
  font-size: 12px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.grade--again .grade__label {
  color: var(--danger);
}

.grade--again:hover {
  background: var(--danger-soft);
}

.grade--hard:hover {
  background: var(--surface-2);
}

.grade--good .grade__label {
  color: var(--primary);
}

.grade--good:hover {
  background: var(--primary-soft);
}

.grade--easy .grade__label {
  color: var(--success);
}

.grade--easy:hover {
  background: var(--success-soft);
}

.state {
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

.state[aria-busy="true"] {
  border: none;
  background: none;
  color: var(--muted);
}

.state > svg:not(.spin) {
  color: var(--primary);
}

.state > .state__icon {
  color: var(--success);
}

.state h2 {
  margin: 8px 0 0;
  font-size: 20px;
}

.state p {
  margin: 0 0 12px;
  max-width: 360px;
  color: var(--muted);
}
</style>
