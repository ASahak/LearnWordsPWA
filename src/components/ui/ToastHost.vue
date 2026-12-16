<script setup>
import { CircleCheck, CircleAlert, Info, X } from "@lucide/vue";
import { useToast } from "@/composables/useToast";

const { toasts, dismiss } = useToast();
const icons = { success: CircleCheck, error: CircleAlert, info: Info };

function runAction(toast) {
  dismiss(toast.id);
  toast.action.onClick();
}
</script>

<template>
  <div class="toasts" aria-live="polite">
    <TransitionGroup name="toast">
      <div
        v-for="toast in toasts"
        :key="toast.id"
        :class="['toast', `toast--${toast.type}`]"
        role="status"
      >
        <component :is="icons[toast.type]" :size="18" class="toast__icon" />
        <span class="toast__msg">{{ toast.message }}</span>
        <button v-if="toast.action" class="toast__action" @click="runAction(toast)">
          {{ toast.action.label }}
        </button>
        <button class="toast__close" aria-label="Dismiss" @click="dismiss(toast.id)">
          <X :size="16" />
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.toasts {
  position: fixed;
  left: 50%;
  /* Sits above the floating "Add word" button. */
  bottom: calc(88px + env(safe-area-inset-bottom));
  transform: translateX(-50%);
  z-index: 1000;
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: min(440px, calc(100vw - 32px));
  pointer-events: none;
}

.toast {
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 8px 10px 14px;
  border-radius: var(--radius);
  background: var(--text);
  color: var(--bg);
  box-shadow: var(--shadow-lg);
  font-size: 14px;
  font-weight: 500;
}

.toast__icon {
  flex: none;
}

.toast--success .toast__icon {
  color: #4ade80;
}

.toast--error .toast__icon {
  color: #f87171;
}

.toast__msg {
  flex: 1;
  min-width: 0;
}

.toast__action {
  border: none;
  background: transparent;
  color: var(--primary-soft);
  font-weight: 700;
  padding: 6px 8px;
  border-radius: var(--radius-sm);
  text-transform: uppercase;
  font-size: 13px;
  letter-spacing: 0.03em;
}

.toast__action:hover {
  background: rgb(255 255 255 / 12%);
}

.toast__close {
  display: grid;
  place-items: center;
  border: none;
  background: transparent;
  color: inherit;
  opacity: 0.6;
  padding: 6px;
  border-radius: 50%;
}

.toast__close:hover {
  opacity: 1;
}

.toast-enter-active,
.toast-leave-active {
  transition:
    opacity 0.2s,
    transform 0.2s;
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(10px);
}
</style>
