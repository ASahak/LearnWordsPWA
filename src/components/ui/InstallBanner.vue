<script setup>
import { Download, Share, SquarePlus } from "@lucide/vue";
import { useInstallApp } from "@/composables/useInstallApp";

const { canPrompt, showIosHint, install } = useInstallApp();
</script>

<template>
  <div v-if="canPrompt || showIosHint" class="install">
    <template v-if="canPrompt">
      <p class="install__text">Get LearnWords on your home screen. It works offline.</p>
      <button type="button" class="btn btn--primary btn--sm" @click="install">
        <Download :size="16" /> Install app
      </button>
    </template>
    <p v-else class="install__text">
      To install, open this page in Safari, tap
      <Share :size="15" class="install__icon" aria-label="Share" /> then
      <strong>Add to Home Screen</strong>
      <SquarePlus :size="15" class="install__icon" aria-hidden="true" />
    </p>
  </div>
</template>

<style scoped>
.install {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  max-width: 400px;
  margin-top: 16px;
  padding: 12px 14px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
}

.install__text {
  flex: 1;
  margin: 0;
  font-size: 14px;
  color: var(--muted);
}

.install__icon {
  vertical-align: -2px;
  color: var(--primary);
}

.install .btn {
  flex: none;
  gap: 6px;
}
</style>
