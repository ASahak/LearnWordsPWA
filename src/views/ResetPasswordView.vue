<script setup>
import { ref } from "vue";
import { LoaderCircle, MailCheck } from "@lucide/vue";
import AuthLayout from "@/components/AuthLayout.vue";
import TextField from "@/components/ui/TextField.vue";
import { useAuthStore } from "@/stores/auth";
import { authErrorMessage } from "@/firebase/auth";
import { email as validateEmail } from "@/lib/validate";

const auth = useAuthStore();

const email = ref("");
const error = ref("");
const sentTo = ref("");
const busy = ref(false);

async function submit() {
  error.value = validateEmail(email.value);
  if (error.value) return;

  busy.value = true;
  try {
    await auth.sendReset(email.value.trim());
    sentTo.value = email.value.trim();
  } catch (err) {
    error.value = authErrorMessage(err);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <AuthLayout
    title="Reset your password"
    subtitle="We'll email you a link to choose a new password."
  >
    <div v-if="sentTo" class="sent" role="status">
      <MailCheck :size="22" />
      <p>
        If an account exists for <strong>{{ sentTo }}</strong>, a reset link is on its way. Check
        your inbox and spam folder.
      </p>
    </div>
    <form v-else novalidate @submit.prevent="submit">
      <TextField
        v-model="email"
        label="Email"
        type="email"
        autocomplete="email"
        inputmode="email"
        placeholder="you@example.com"
        :error="error"
        autofocus
      />
      <button class="btn btn--primary btn--block" type="submit" :disabled="busy">
        <LoaderCircle v-if="busy" :size="18" class="spin" />
        {{ busy ? "Sending…" : "Send reset link" }}
      </button>
    </form>
    <template #footer>
      Remembered it? <RouterLink :to="{ name: 'login' }">Back to sign in</RouterLink>
    </template>
  </AuthLayout>
</template>

<style scoped>
.sent {
  display: flex;
  gap: 12px;
  margin-top: 24px;
  padding: 14px 16px;
  border-radius: var(--radius);
  background: var(--success-soft);
  color: var(--text);
}

.sent svg {
  flex: none;
  color: var(--success);
  margin-top: 1px;
}

.sent p {
  margin: 0;
  font-size: 15px;
}
</style>
