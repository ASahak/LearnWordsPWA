<script setup>
defineProps({ size: { type: Number, default: 32 } });
</script>

<template>
  <span class="logo">
    <img src="/img/icons/logo.svg" :width="size" :height="size" alt="" />
    <span class="logo__text">Learn<strong>Words</strong></span>
  </span>
</template>

<style scoped>
.logo {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-size: 19px;
  letter-spacing: -0.01em;
  color: var(--text);
  font-weight: 500;
}

.logo strong {
  color: var(--primary);
  font-weight: 800;
}
</style>
