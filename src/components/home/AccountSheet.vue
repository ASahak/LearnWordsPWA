<script setup>
import { ref } from "vue";
import { LoaderCircle, LogOut } from "@lucide/vue";
import BaseSheet from "@/components/ui/BaseSheet.vue";
import { useAuthStore } from "@/stores/auth";
import { useLibraryStore } from "@/stores/library";
import { useToast } from "@/composables/useToast";

const open = defineModel("open", { type: Boolean, default: false });

const auth = useAuthStore();
const library = useLibraryStore();
const toast = useToast();
const busy = ref(false);

async function signOut() {
  busy.value = true;
  try {
    await auth.logout();
    open.value = false;
  } catch (err) {
    toast.error(err);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <BaseSheet v-model:open="open" title="Account">
    <div class="profile">
      <span class="profile__avatar">{{ auth.initials }}</span>
      <div class="profile__text">
        <strong>{{ auth.user?.displayName || "Your account" }}</strong>
        <span>{{ auth.user?.email }}</span>
      </div>
    </div>

    <dl class="stats">
      <div>
        <dt>Languages</dt>
        <dd>{{ library.languages.length }}</dd>
      </div>
      <div>
        <dt>Total words</dt>
        <dd>{{ Object.values(library.wordCounts).reduce((a, b) => a + b, 0) }}</dd>
      </div>
    </dl>

    <button type="button" class="btn btn--danger btn--block" :disabled="busy" @click="signOut">
      <LoaderCircle v-if="busy" :size="18" class="spin" />
      <LogOut v-else :size="18" />
      Sign out
    </button>
  </BaseSheet>
</template>

<style scoped>
.profile {
  display: flex;
  align-items: center;
  gap: 14px;
}

.profile__avatar {
  display: grid;
  place-items: center;
  flex: none;
  width: 52px;
  height: 52px;
  border-radius: 50%;
  background: var(--primary);
  color: var(--primary-ink);
  font-weight: 800;
  font-size: 18px;
}

.profile__text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.profile__text strong {
  font-size: 17px;
}

.profile__text span {
  color: var(--muted);
  font-size: 14px;
  overflow-wrap: anywhere;
}

.stats {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin: 20px 0;
}

.stats div {
  padding: 12px 14px;
  border-radius: var(--radius);
  background: var(--surface-2);
}

.stats dt {
  font-size: 13px;
  color: var(--muted);
}

.stats dd {
  margin: 0;
  font-size: 22px;
  font-weight: 800;
}
</style>
