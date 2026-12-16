<script setup>
import { Check, ChevronRight, Tag } from "@lucide/vue";
import SpeakButton from "@/components/ui/SpeakButton.vue";
import { termOf, translationOf } from "@/lib/words";

defineProps({
  words: { type: Array, required: true },
  lang: { type: String, required: true },
  highlightId: { type: Number, default: null },
  // id -> pending isLearned value, shown before the server confirms it
  learnedOverrides: { type: Object, default: () => ({}) },
});
defineEmits(["open", "toggle-learned"]);

const isLearned = (word, overrides) =>
  word.publication in overrides ? overrides[word.publication] : Boolean(word.isLearned);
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
        class="row__check"
        :aria-pressed="isLearned(word, learnedOverrides)"
        :aria-label="
          isLearned(word, learnedOverrides)
            ? `Mark “${termOf(word, lang)}” as not learned`
            : `Mark “${termOf(word, lang)}” as learned`
        "
        @click="$emit('toggle-learned', word)"
      >
        <Check :size="16" :stroke-width="3" />
      </button>
      <button type="button" class="row__main" @click="$emit('open', word)">
        <span class="row__text">
          <span class="row__term">{{ termOf(word, lang) }}</span>
          <span class="row__translation">{{ translationOf(word) }}</span>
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

.row__main:hover {
  background: var(--surface-hover);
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
