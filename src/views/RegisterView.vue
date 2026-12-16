<script setup>
import { reactive, ref } from "vue";
import { useRouter } from "vue-router";
import { LoaderCircle } from "@lucide/vue";
import AuthLayout from "@/components/AuthLayout.vue";
import TextField from "@/components/ui/TextField.vue";
import { useAuthStore } from "@/stores/auth";
import { authErrorMessage } from "@/firebase/auth";
import { email, isValid, minLength, required } from "@/lib/validate";

const auth = useAuthStore();
const router = useRouter();

const form = reactive({ name: "", email: "", password: "", confirm: "" });
const errors = reactive({ name: "", email: "", password: "", confirm: "" });
const formError = ref("");
const busy = ref(false);

async function submit() {
  errors.name = required(form.name, "Enter your name.");
  errors.email = email(form.email);
  errors.password = minLength(form.password, 6, "Use at least 6 characters.");
  errors.confirm = form.confirm === form.password ? "" : "Passwords don't match.";
  formError.value = "";
  if (!isValid(errors)) return;

  busy.value = true;
  try {
    await auth.register({
      name: form.name.trim(),
      email: form.email.trim(),
      password: form.password,
    });
    await router.replace({ name: "home" });
  } catch (err) {
    formError.value = authErrorMessage(err);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <AuthLayout title="Create your account" subtitle="Start building your personal vocabulary.">
    <form novalidate @submit.prevent="submit">
      <TextField
        v-model="form.name"
        label="Name"
        autocomplete="name"
        placeholder="Your name"
        :error="errors.name"
        autofocus
      />
      <TextField
        v-model="form.email"
        label="Email"
        type="email"
        autocomplete="email"
        inputmode="email"
        placeholder="you@example.com"
        :error="errors.email"
      />
      <TextField
        v-model="form.password"
        label="Password"
        type="password"
        autocomplete="new-password"
        placeholder="At least 6 characters"
        :error="errors.password"
      />
      <TextField
        v-model="form.confirm"
        label="Confirm password"
        type="password"
        autocomplete="new-password"
        placeholder="Repeat your password"
        :error="errors.confirm"
      />
      <p v-if="formError" class="field__error" role="alert">{{ formError }}</p>
      <button class="btn btn--primary btn--block" type="submit" :disabled="busy">
        <LoaderCircle v-if="busy" :size="18" class="spin" />
        {{ busy ? "Creating account…" : "Create account" }}
      </button>
    </form>
    <template #footer>
      Already have an account? <RouterLink :to="{ name: 'login' }">Sign in</RouterLink>
    </template>
  </AuthLayout>
</template>
