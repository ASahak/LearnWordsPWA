<script setup>
import { useId } from "vue";

const model = defineModel({ type: String, default: "" });
defineProps({
  label: { type: String, required: true },
  error: { type: String, default: "" },
  hint: { type: String, default: "" },
});
defineOptions({ inheritAttrs: false });

const id = useId();
</script>

<template>
  <div class="field">
    <label class="field__label" :for="id">{{ label }}</label>
    <input
      :id="id"
      v-model="model"
      class="input"
      :aria-invalid="error ? 'true' : undefined"
      :aria-describedby="error || hint ? `${id}-msg` : undefined"
      v-bind="$attrs"
    />
    <p v-if="error" :id="`${id}-msg`" class="field__error">{{ error }}</p>
    <p v-else-if="hint" :id="`${id}-msg`" class="field__hint">{{ hint }}</p>
  </div>
</template>
