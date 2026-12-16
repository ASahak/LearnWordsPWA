<script setup>
import { watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useAuthStore } from "@/stores/auth";
import ToastHost from "@/components/ui/ToastHost.vue";

const auth = useAuthStore();
const route = useRoute();
const router = useRouter();

// Signed out (here or in another tab) while on a protected page.
watch(
  () => auth.user,
  (user) => {
    if (auth.ready && !user && route.meta.requiresAuth) router.replace({ name: "login" });
  },
);
</script>

<template>
  <RouterView />
  <ToastHost />
</template>
