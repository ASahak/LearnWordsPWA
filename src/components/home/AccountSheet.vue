<script setup>
import { ref } from "vue";
import { Download, LoaderCircle, LogOut, Share2 } from "@lucide/vue";
import BaseSheet from "@/components/ui/BaseSheet.vue";
import { useAuthStore } from "@/stores/auth";
import { useLibraryStore } from "@/stores/library";
import { useToast } from "@/composables/useToast";
import { useInstallApp } from "@/composables/useInstallApp";
import { shareApp } from "@/lib/share";

const open = defineModel("open", { type: Boolean, default: false });

const auth = useAuthStore();
const library = useLibraryStore();
const toast = useToast();
const busy = ref(false);
const { canPrompt, install } = useInstallApp();

async function share() {
  try {
    if ((await shareApp()) === "copied") toast.success("Link copied. Send it to a friend!");
  } catch (err) {
    toast.error(err);
  }
}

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

    <div class="actions">
      <button type="button" class="btn btn--block" @click="share">
        <Share2 :size="18" />
        Share LearnWords with a friend
      </button>
      <button v-if="canPrompt" type="button" class="btn btn--block" @click="install">
        <Download :size="18" />
        Install the app
      </button>
    </div>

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

.actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 12px;
}

.stats dd {
  margin: 0;
  font-size: 22px;
  font-weight: 800;
}
</style>
