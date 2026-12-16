<script setup>
import { ChevronDown, Globe } from "@lucide/vue";
import AppLogo from "@/components/ui/AppLogo.vue";
import { languageName } from "@/lib/constants";

defineProps({
  lang: { type: String, required: true },
  initials: { type: String, required: true },
});
defineEmits(["open-languages", "open-account"]);
</script>

<template>
  <header class="header">
    <div class="container header__inner">
      <AppLogo />
      <div class="header__actions">
        <button class="lang-btn" type="button" @click="$emit('open-languages')">
          <Globe :size="16" />
          <span>{{ languageName(lang) }}</span>
          <ChevronDown :size="16" />
        </button>
        <button class="avatar" type="button" aria-label="Account" @click="$emit('open-account')">
          {{ initials }}
        </button>
      </div>
    </div>
  </header>
</template>

<style scoped>
.header {
  position: sticky;
  top: 0;
  z-index: 20;
  padding-top: env(safe-area-inset-top);
  background: color-mix(in srgb, var(--bg) 85%, transparent);
  backdrop-filter: saturate(180%) blur(12px);
  border-bottom: 1px solid var(--border);
}

.header__inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 60px;
}

.header__actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.lang-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 36px;
  padding: 0 10px 0 12px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: var(--surface);
  font-size: 14px;
  font-weight: 600;
  color: var(--text);
}

.lang-btn:hover {
  background: var(--surface-hover);
}

.lang-btn svg {
  color: var(--muted);
}

.avatar {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border: none;
  border-radius: 50%;
  background: var(--primary);
  color: var(--primary-ink);
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.02em;
}

.avatar:hover {
  background: var(--primary-hover);
}
</style>
