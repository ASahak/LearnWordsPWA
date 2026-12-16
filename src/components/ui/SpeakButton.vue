<script setup>
import { onBeforeUnmount, ref } from "vue";
import { Volume2 } from "@lucide/vue";
import { canSpeak, speak } from "@/lib/speech";

const props = defineProps({
  text: { type: String, required: true },
  lang: { type: String, required: true },
  size: { type: Number, default: 20 },
});

const supported = canSpeak();
const speaking = ref(false);

async function play() {
  speaking.value = true;
  await speak(props.text, props.lang);
  speaking.value = false;
}

onBeforeUnmount(() => {
  if (speaking.value) window.speechSynthesis.cancel();
});
</script>

<template>
  <button
    v-if="supported && text"
    type="button"
    :class="['icon-btn', 'speak', { 'speak--active': speaking }]"
    :aria-label="`Pronounce “${text}”`"
    @click.stop="play"
  >
    <Volume2 :size="size" />
  </button>
</template>

<style scoped>
.speak--active {
  color: var(--primary);
  background: var(--primary-soft);
}
</style>
