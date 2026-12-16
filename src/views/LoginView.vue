<script setup>
import { reactive, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { LoaderCircle } from "@lucide/vue";
import AuthLayout from "@/components/AuthLayout.vue";
import TextField from "@/components/ui/TextField.vue";
import { useAuthStore } from "@/stores/auth";
import { authErrorMessage } from "@/firebase/auth";
import { email, isValid, required } from "@/lib/validate";

const auth = useAuthStore();
const router = useRouter();
const route = useRoute();

const form = reactive({ email: "", password: "" });
const errors = reactive({ email: "", password: "" });
const formError = ref("");
const busy = ref(false);

async function submit() {
  errors.email = email(form.email);
  errors.password = required(form.password, "Enter your password.");
  formError.value = "";
  if (!isValid(errors)) return;

  busy.value = true;
  try {
    await auth.login(form.email.trim(), form.password);
    const redirect = typeof route.query.redirect === "string" ? route.query.redirect : "/";
    await router.replace(redirect.startsWith("/") ? redirect : "/");
  } catch (err) {
    formError.value = authErrorMessage(err);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <AuthLayout title="Welcome back" subtitle="Sign in to keep learning your words.">
    <form novalidate @submit.prevent="submit">
      <TextField
        v-model="form.email"
        label="Email"
        type="email"
        autocomplete="email"
        inputmode="email"
        placeholder="you@example.com"
        :error="errors.email"
        autofocus
      />
      <TextField
        v-model="form.password"
        label="Password"
        type="password"
        autocomplete="current-password"
        placeholder="Your password"
        :error="errors.password"
      />
      <RouterLink :to="{ name: 'reset-password' }" class="forgot">Forgot password?</RouterLink>
      <p v-if="formError" class="field__error" role="alert">{{ formError }}</p>
      <button class="btn btn--primary btn--block" type="submit" :disabled="busy">
        <LoaderCircle v-if="busy" :size="18" class="spin" />
        {{ busy ? "Signing in…" : "Sign in" }}
      </button>
    </form>
    <template #footer>
      New here? <RouterLink :to="{ name: 'register' }">Create an account</RouterLink>
    </template>
  </AuthLayout>
</template>

<style scoped>
.forgot {
  align-self: flex-end;
  margin-top: -6px;
  font-size: 14px;
}
</style>
