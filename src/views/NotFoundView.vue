<script setup>
import AuthLayout from "@/components/AuthLayout.vue";
</script>

<template>
  <AuthLayout title="Page not found" subtitle="The page you're looking for doesn't exist.">
    <RouterLink to="/" class="btn btn--primary btn--block home-link">Go to my words</RouterLink>
  </AuthLayout>
</template>

<style scoped>
.home-link {
  margin-top: 24px;
}

.home-link:hover {
  text-decoration: none;
}
</style>
