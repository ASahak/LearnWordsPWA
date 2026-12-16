<script setup>
// Modal built on the native <dialog>: focus trapping, Esc to close and inert
// background come from the browser. Bottom sheet on phones, centred card on desktop.
import { nextTick, onMounted, ref, watch } from "vue";
import { X } from "@lucide/vue";

const open = defineModel("open", { type: Boolean, default: false });
defineProps({ title: { type: String, required: true } });

const dialog = ref(null);

async function sync(isOpen) {
  await nextTick();
  const el = dialog.value;
  if (!el) return;
  if (isOpen && !el.open) el.showModal();
  if (!isOpen && el.open) el.close();
}

watch(open, sync);
onMounted(() => sync(open.value));

function onBackdropClick(event) {
  if (event.target === dialog.value) open.value = false;
}
</script>

<template>
  <dialog ref="dialog" class="sheet" @close="open = false" @click="onBackdropClick">
    <div v-if="open" class="sheet__panel">
      <header class="sheet__header">
        <h2 class="sheet__title">{{ title }}</h2>
        <button class="icon-btn" type="button" aria-label="Close" @click="open = false">
          <X :size="20" />
        </button>
      </header>
      <div class="sheet__body">
        <slot />
      </div>
      <footer v-if="$slots.footer" class="sheet__footer">
        <slot name="footer" />
      </footer>
    </div>
  </dialog>
</template>

<style scoped>
.sheet {
  padding: 0;
  border: none;
  background: transparent;
  color: var(--text);
  max-width: 100vw;
  max-height: 100dvh;
  width: 100%;
  margin: auto auto 0;
  overflow: visible;
}

.sheet::backdrop {
  background: rgb(10 10 25 / 45%);
  backdrop-filter: blur(2px);
  animation: fade 0.2s ease;
}

.sheet__panel {
  display: flex;
  flex-direction: column;
  max-height: 92dvh;
  background: var(--surface);
  border-radius: var(--radius-lg) var(--radius-lg) 0 0;
  box-shadow: var(--shadow-lg);
  padding-bottom: env(safe-area-inset-bottom);
  animation: slide-up 0.25s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.sheet__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 12px 6px 20px;
}

.sheet__title {
  margin: 0;
  font-size: 19px;
  font-weight: 700;
}

.sheet__body {
  padding: 10px 20px 20px;
  overflow-y: auto;
}

.sheet__footer {
  display: flex;
  gap: 10px;
  padding: 12px 20px 16px;
  border-top: 1px solid var(--border);
}

@media (min-width: 640px) {
  .sheet {
    width: min(520px, calc(100vw - 32px));
    margin: auto;
  }

  .sheet__panel {
    border-radius: var(--radius-lg);
    max-height: 86dvh;
    animation: pop 0.2s cubic-bezier(0.2, 0.8, 0.2, 1);
  }
}

@keyframes fade {
  from {
    opacity: 0;
  }
}

@keyframes slide-up {
  from {
    transform: translateY(40px);
    opacity: 0;
  }
}

@keyframes pop {
  from {
    transform: scale(0.96);
    opacity: 0;
  }
}
</style>
