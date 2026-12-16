<script setup>
import AppLogo from "@/components/ui/AppLogo.vue";
import InstallBanner from "@/components/ui/InstallBanner.vue";

defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: "" },
});
</script>

<template>
  <main class="auth">
    <div class="auth__card">
      <AppLogo :size="36" class="auth__logo" />
      <h1 class="auth__title">{{ title }}</h1>
      <p v-if="subtitle" class="auth__subtitle">{{ subtitle }}</p>
      <slot />
    </div>
    <p v-if="$slots.footer" class="auth__footer">
      <slot name="footer" />
    </p>
    <InstallBanner />
  </main>
</template>

<style scoped>
.auth {
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 32px 16px;
  background:
    radial-gradient(1200px 500px at 50% -10%, var(--primary-soft), transparent 70%), var(--bg);
}

.auth__card {
  width: 100%;
  max-width: 400px;
  padding: 32px 24px 28px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow);
}

.auth__logo {
  margin-bottom: 24px;
}

.auth__title {
  margin: 0;
  font-size: 24px;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.auth__subtitle {
  margin: 6px 0 0;
  color: var(--muted);
}

.auth__footer {
  margin: 20px 0 0;
  color: var(--muted);
  font-size: 15px;
}

:slotted(form) {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-top: 24px;
}

@media (min-width: 480px) {
  .auth__card {
    padding: 40px 36px 32px;
  }
}
</style>
