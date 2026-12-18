<script setup>
import { onBeforeUnmount, reactive, watch } from "vue";
import { Check, ChevronRight, LoaderCircle, Tag } from "@lucide/vue";
import SpeakButton from "@/components/ui/SpeakButton.vue";
import { usePreferencesStore } from "@/stores/preferences";
import { termOf, translationOf } from "@/lib/words";

defineProps({
  words: { type: Array, required: true },
  lang: { type: String, required: true },
  highlightId: { type: Number, default: null },
  // id -> saved isLearned value, shown until the list snapshot catches up
  learnedOverrides: { type: Object, default: () => ({}) },
  // ids whose learned toggle is still saving
  learnedPending: { type: Set, default: () => new Set() },
  // ids that were just toggled, to play the check animation
  learnedPopped: { type: Set, default: () => new Set() },
});
defineEmits(["open", "toggle-learned"]);

const isLearned = (word, overrides) =>
  word.publication in overrides ? overrides[word.publication] : Boolean(word.isLearned);

const prefs = usePreferencesStore();
const REHIDE_MS = 5000;

// Words the user has tapped open while blurring is on; each hides itself again
// after REHIDE_MS so the list doesn't fill up with revealed answers.
const revealed = reactive(new Set());
const timers = new Map();

function hide(id) {
  clearTimeout(timers.get(id));
  timers.delete(id);
  revealed.delete(id);
}

function hideAll() {
  [...revealed].forEach(hide);
}

const blurs = (side) => prefs.blurEnabled && prefs.blurSide === side;
const isHidden = (word, side) => blurs(side) && !revealed.has(word.publication);

// Tapping the blurred text peeks at it instead of opening the word.
function peek(event, word, side) {
  if (!blurs(side)) return;
  event.stopPropagation();
  const id = word.publication;
  if (revealed.has(id)) return hide(id);
  revealed.add(id);
  timers.set(
    id,
    setTimeout(() => hide(id), REHIDE_MS),
  );
}

watch(() => [prefs.blurEnabled, prefs.blurSide], hideAll);
onBeforeUnmount(hideAll);

const blurClasses = (word, side) => ({
  "is-peekable": blurs(side),
  "is-hidden": isHidden(word, side),
});

const peekTitle = (word, side) =>
  blurs(side) ? (isHidden(word, side) ? "Tap to reveal" : "Tap to hide") : undefined;
</script>

<template>
  <TransitionGroup tag="ul" name="row" class="list">
    <li
      v-for="word in words"
      :key="word.publication"
      :data-word-id="word.publication"
      :class="[
        'row',
        {
          'row--learned': isLearned(word, learnedOverrides),
          'row--highlight': word.publication === highlightId,
        },
      ]"
    >
      <button
        type="button"
        :class="[
          'row__check',
          {
            'is-pending': learnedPending.has(word.publication),
            'is-popped': learnedPopped.has(word.publication),
          },
        ]"
        :aria-pressed="isLearned(word, learnedOverrides)"
        :aria-busy="learnedPending.has(word.publication)"
        :aria-label="
          isLearned(word, learnedOverrides)
            ? `Mark “${termOf(word, lang)}” as not learned`
            : `Mark “${termOf(word, lang)}” as learned`
        "
        @click="$emit('toggle-learned', word)"
      >
        <LoaderCircle
          v-if="learnedPending.has(word.publication)"
          :size="18"
          :stroke-width="2.5"
          class="spin"
        />
        <Check v-else :size="16" :stroke-width="3" />
      </button>
      <button type="button" class="row__main" @click="$emit('open', word)">
        <span class="row__text">
          <span
            :class="['row__term', blurClasses(word, 'term')]"
            :title="peekTitle(word, 'term')"
            @click="peek($event, word, 'term')"
            >{{ termOf(word, lang) }}</span
          >
          <span
            :class="['row__translation', blurClasses(word, 'translation')]"
            :title="peekTitle(word, 'translation')"
            @click="peek($event, word, 'translation')"
            >{{ translationOf(word) }}</span
          >
        </span>
        <span v-if="word.groupName" class="row__group">
          <Tag :size="12" />{{ word.groupName }}
        </span>
        <ChevronRight :size="18" class="row__chevron" />
      </button>
      <SpeakButton :text="termOf(word, lang)" :lang="lang" :size="18" class="row__speak" />
    </li>
  </TransitionGroup>
</template>

<style scoped>
.list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.row {
  display: flex;
  align-items: center;
  border-top: 1px solid var(--border);
  transition: background 0.3s;
}

@media (hover: hover) {
  .row:hover {
    background: var(--surface-hover);
  }
}

.row:first-child {
  border-top: none;
}

.row--highlight {
  animation: highlight 2.2s ease;
}

@keyframes highlight {
  0%,
  40% {
    background: var(--highlight);
  }
}

.row__check {
  flex: none;
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  margin: 0 4px 0 16px;
  padding: 0;
  border: 2px solid var(--border);
  border-radius: 50%;
  background: transparent;
  color: transparent;
  position: relative;
  transition:
    background 0.15s,
    border-color 0.15s,
    color 0.15s;
}

.row__check:hover {
  border-color: var(--success);
}

.row--learned .row__check {
  background: var(--success);
  border-color: var(--success);
  color: #fff;
}

.row__check.is-pending,
.row--learned .row__check.is-pending {
  border-color: transparent;
  background: transparent;
  color: var(--success);
  cursor: progress;
}

.row__check.is-popped {
  animation: check-pop 0.45s ease;
}

.row__check.is-popped::after {
  content: "";
  position: absolute;
  inset: -2px;
  border-radius: 50%;
  box-shadow: 0 0 0 0 var(--success);
  animation: check-ring 0.6s ease-out;
  pointer-events: none;
}

@keyframes check-pop {
  0% {
    transform: scale(0.7);
  }
  55% {
    transform: scale(1.18);
  }
  100% {
    transform: scale(1);
  }
}

@keyframes check-ring {
  from {
    box-shadow: 0 0 0 0 color-mix(in srgb, var(--success) 55%, transparent);
  }
  to {
    box-shadow: 0 0 0 10px transparent;
  }
}

.row__main {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 60px;
  padding: 10px 12px 10px 10px;
  border: none;
  background: transparent;
  text-align: left;
}

.row__text {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.row__term {
  font-weight: 650;
  font-size: 16px;
  overflow-wrap: anywhere;
}

.row--learned .row__term {
  color: var(--muted);
}

.row__translation {
  font-size: 14px;
  color: var(--muted);
  overflow-wrap: anywhere;
}

.is-peekable {
  align-self: flex-start;
  cursor: pointer;
  transition: filter 0.2s;
}

.is-peekable.is-hidden {
  filter: blur(5px);
  user-select: none;
}

.row__group {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  max-width: 40%;
  padding: 3px 8px;
  border-radius: 999px;
  background: var(--primary-soft);
  color: var(--primary);
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.row__speak {
  flex: none;
  margin-right: 8px;
}

.row__chevron {
  flex: none;
  color: var(--faint);
}

.row-enter-active {
  transition:
    opacity 0.25s,
    transform 0.25s;
}

.row-leave-active {
  transition: opacity 0.2s;
}

.row-enter-from {
  opacity: 0;
  transform: translateY(-6px);
}

.row-leave-to {
  opacity: 0;
}
</style>
