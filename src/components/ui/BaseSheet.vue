<script setup>
// Modal built on the native <dialog>: focus trapping, Esc to close and inert
// background come from the browser. Bottom sheet on phones, centred card on desktop.
// On phones the sheet can be dragged down to dismiss, like a native bottom sheet.
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from "vue";
import { X } from "@lucide/vue";

const open = defineModel("open", { type: Boolean, default: false });
defineProps({ title: { type: String, required: true } });

const dialog = ref(null);
const panel = ref(null);
const body = ref(null);

// ---- Open / close ----
// Closing plays the exit animation first and only then closes the <dialog>.
const closing = ref(false);
let closeTimer = 0;

async function sync(isOpen) {
  await nextTick();
  const el = dialog.value;
  if (!el) return;
  if (isOpen) {
    // Reopened while the exit animation was still running.
    clearTimeout(closeTimer);
    closing.value = false;
    drag.y = 0;
    if (!el.open) el.showModal();
  } else if (el.open && !closing.value) {
    closing.value = true;
    // Fallback in case animationend never fires (e.g. the tab is in the background).
    closeTimer = setTimeout(finishClose, 400);
  }
}

function finishClose() {
  clearTimeout(closeTimer);
  if (!closing.value) return;
  closing.value = false;
  dialog.value?.close();
  drag.y = 0;
}

function onAnimationEnd(event) {
  if (event.target === panel.value && closing.value) finishClose();
}

// Closed by the browser itself rather than through `open`.
function onClose() {
  clearTimeout(closeTimer);
  closing.value = false;
  drag.y = 0;
  open.value = false;
}

watch(open, sync);
onMounted(() => sync(open.value));
onBeforeUnmount(() => clearTimeout(closeTimer));

function onBackdropClick(event) {
  if (event.target === dialog.value) open.value = false;
}

// ---- Swipe down to dismiss ----
const drag = reactive({ y: 0, active: false });
let gesture = null;

function onTouchStart(event) {
  gesture = null;
  if (closing.value || event.touches.length > 1) return;
  if (!window.matchMedia("(max-width: 639px)").matches) return;
  const touch = event.touches[0];
  const scroller = body.value;
  gesture = {
    x: touch.clientX,
    y: touch.clientY,
    // Inside the scrollable body a pull only drags the sheet once it's scrolled to the top.
    canDrag: !scroller?.contains(event.target) || scroller.scrollTop <= 0,
    lastY: touch.clientY,
    lastTime: event.timeStamp,
    velocity: 0,
  };
}

function onTouchMove(event) {
  if (!gesture) return;
  const touch = event.touches[0];
  const dy = touch.clientY - gesture.y;
  const dx = touch.clientX - gesture.x;

  if (!drag.active) {
    // Scrolling up or sideways: leave the gesture to the browser.
    if (!gesture.canDrag || dy < 0 || Math.abs(dx) > Math.abs(dy)) {
      gesture = null;
      return;
    }
    // Claim the pull right away so the browser doesn't start an overscroll.
    event.preventDefault();
    if (dy < 6) return;
    drag.active = true;
    gesture.y = touch.clientY;
  }

  event.preventDefault();
  const dt = event.timeStamp - gesture.lastTime;
  if (dt > 0) gesture.velocity = (touch.clientY - gesture.lastY) / dt;
  gesture.lastY = touch.clientY;
  gesture.lastTime = event.timeStamp;
  drag.y = Math.max(0, touch.clientY - gesture.y);
}

function onTouchEnd() {
  const velocity = gesture?.velocity ?? 0;
  gesture = null;
  if (!drag.active) return;
  drag.active = false;
  const height = panel.value?.offsetHeight || window.innerHeight;
  // A quarter of the way down, or a quick flick, dismisses; anything less snaps back.
  if (drag.y > height * 0.25 || (velocity > 0.5 && drag.y > 24)) open.value = false;
  else drag.y = 0;
}

const panelStyle = computed(() => (drag.y ? { transform: `translateY(${drag.y}px)` } : null));
const dialogStyle = computed(() => {
  const height = panel.value?.offsetHeight || window.innerHeight;
  return drag.y ? { "--backdrop-opacity": Math.max(0, 1 - drag.y / height) } : null;
});
</script>

<template>
  <dialog
    ref="dialog"
    :class="['sheet', { 'sheet--closing': closing }]"
    :style="dialogStyle"
    @cancel.prevent="open = false"
    @close="onClose"
    @click="onBackdropClick"
  >
    <div
      v-if="open || closing"
      ref="panel"
      :class="[
        'sheet__panel',
        { 'sheet__panel--dragging': drag.active, 'sheet__panel--closing': closing },
      ]"
      :style="panelStyle"
      @animationend="onAnimationEnd"
      @touchstart="onTouchStart"
      @touchmove="onTouchMove"
      @touchend="onTouchEnd"
      @touchcancel="onTouchEnd"
    >
      <span class="sheet__grabber" aria-hidden="true" />
      <header class="sheet__header">
        <h2 class="sheet__title">{{ title }}</h2>
        <button class="icon-btn" type="button" aria-label="Close" @click="open = false">
          <X :size="20" />
        </button>
      </header>
      <div ref="body" class="sheet__body">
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
  opacity: var(--backdrop-opacity, 1);
  animation: fade 0.2s ease;
}

.sheet--closing::backdrop {
  animation: fade-out 0.22s ease forwards;
}

.sheet__panel {
  display: flex;
  flex-direction: column;
  max-height: 92dvh;
  background: var(--surface);
  border-radius: var(--radius-lg) var(--radius-lg) 0 0;
  box-shadow: var(--shadow-lg);
  padding-bottom: env(safe-area-inset-bottom);
  animation: slide-up 0.28s cubic-bezier(0.2, 0.8, 0.2, 1);
  transition: transform 0.25s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.sheet__panel--dragging {
  transition: none;
}

.sheet__panel--closing {
  animation: slide-down 0.22s cubic-bezier(0.4, 0, 1, 1) forwards;
}

.sheet__grabber {
  align-self: center;
  flex: none;
  width: 36px;
  height: 4px;
  margin-top: 8px;
  border-radius: 999px;
  background: var(--border);
}

.sheet__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 4px 12px 6px 20px;
}

.sheet__title {
  margin: 0;
  font-size: 19px;
  font-weight: 700;
}

.sheet__body {
  padding: 10px 20px 20px;
  overflow-y: auto;
  overscroll-behavior: contain;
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

  .sheet__panel--closing {
    animation: pop-out 0.16s ease-in forwards;
  }

  .sheet__grabber {
    display: none;
  }

  .sheet__header {
    padding-top: 14px;
  }
}

@keyframes fade {
  from {
    opacity: 0;
  }
}

@keyframes fade-out {
  to {
    opacity: 0;
  }
}

@keyframes slide-up {
  from {
    transform: translateY(100%);
  }
}

/* No `from`: starts wherever a drag left the panel. */
@keyframes slide-down {
  to {
    transform: translateY(100%);
  }
}

@keyframes pop {
  from {
    transform: scale(0.96);
    opacity: 0;
  }
}

@keyframes pop-out {
  to {
    transform: scale(0.96);
    opacity: 0;
  }
}
</style>
