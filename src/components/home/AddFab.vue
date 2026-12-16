<script setup>
// Floating "Add word" button for phones. It can be dragged out of the way:
// it snaps to the nearest side and remembers where it was left.
import { computed, onBeforeUnmount, onMounted, reactive } from "vue";
import { Plus } from "@lucide/vue";
import { usePersistentRef } from "@/composables/usePersistentRef";

const emit = defineEmits(["click"]);

const SIZE = 56;
const MARGIN = 16;
const TOP_LIMIT = 72; // keep clear of the header

// null = the default spot from CSS; otherwise the side it's docked to and its
// distance from the bottom of the screen.
const saved = usePersistentRef(
  "lw.fab",
  null,
  (v) => v === null || (["left", "right"].includes(v?.side) && Number.isFinite(v?.bottom)),
);

const viewport = reactive({ width: window.innerWidth, height: window.innerHeight });
const onResize = () => Object.assign(viewport, { width: innerWidth, height: innerHeight });

const clampTop = (top) => Math.min(Math.max(top, TOP_LIMIT), viewport.height - SIZE - 8);

onMounted(() => window.addEventListener("resize", onResize));
onBeforeUnmount(() => window.removeEventListener("resize", onResize));

// ---- Drag ----
const drag = reactive({ active: false, x: 0, y: 0 });
let gesture = null;
let suppressClick = false;

function onPointerDown(event) {
  if (event.button !== 0) return;
  // Touch drags never fire a click, so a flag left over from one would eat this tap.
  suppressClick = false;
  const rect = event.currentTarget.getBoundingClientRect();
  gesture = {
    id: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    offsetX: event.clientX - rect.left,
    offsetY: event.clientY - rect.top,
  };
}

function onPointerMove(event) {
  if (!gesture || event.pointerId !== gesture.id) return;
  if (!drag.active) {
    // A small wobble is still a tap.
    if (Math.hypot(event.clientX - gesture.startX, event.clientY - gesture.startY) < 8) return;
    drag.active = true;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* the pointer is already gone */
    }
  }
  drag.x = Math.min(Math.max(event.clientX - gesture.offsetX, 8), viewport.width - SIZE - 8);
  drag.y = clampTop(event.clientY - gesture.offsetY);
}

function onPointerUp(event) {
  if (!gesture || event.pointerId !== gesture.id) return;
  gesture = null;
  if (!drag.active) return;
  drag.active = false;
  suppressClick = true;
  saved.value = {
    side: drag.x + SIZE / 2 < viewport.width / 2 ? "left" : "right",
    bottom: Math.round(viewport.height - drag.y - SIZE),
  };
}

function onClick() {
  if (suppressClick) {
    suppressClick = false;
    return;
  }
  emit("click");
}

const style = computed(() => {
  if (drag.active) return { left: `${drag.x}px`, top: `${drag.y}px` };
  if (!saved.value) return null;
  const { side, bottom } = saved.value;
  const left = side === "left" ? MARGIN : viewport.width - SIZE - MARGIN;
  return { left: `${left}px`, top: `${clampTop(viewport.height - bottom - SIZE)}px` };
});
</script>

<template>
  <button
    type="button"
    :class="['fab', { 'fab--dragging': drag.active }]"
    :style="style"
    aria-label="Add word"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerUp"
    @click="onClick"
  >
    <Plus :size="26" :stroke-width="2.5" />
  </button>
</template>

<style scoped>
.fab {
  position: fixed;
  right: 16px;
  bottom: calc(68px + env(safe-area-inset-bottom));
  z-index: 15;
  display: grid;
  place-items: center;
  width: 56px;
  height: 56px;
  border: none;
  border-radius: 18px;
  background: var(--primary);
  color: var(--primary-ink);
  box-shadow: var(--shadow-lg);
  /* The page mustn't scroll while the button is being dragged. */
  touch-action: none;
  user-select: none;
  -webkit-touch-callout: none;
  transition:
    left 0.25s cubic-bezier(0.2, 0.8, 0.2, 1),
    top 0.25s cubic-bezier(0.2, 0.8, 0.2, 1),
    transform 0.2s ease;
}

.fab:active {
  transform: scale(0.94);
}

.fab--dragging,
.fab--dragging:active {
  transform: scale(1.08);
  transition: transform 0.2s ease;
  cursor: grabbing;
}
</style>
