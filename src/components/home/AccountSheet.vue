<script setup>
import { ref } from "vue";
import { Download, LoaderCircle, LogOut, Share2 } from "@lucide/vue";
import BaseSheet from "@/components/ui/BaseSheet.vue";
import { useAuthStore } from "@/stores/auth";
import { useLibraryStore } from "@/stores/library";
import { BLUR_SIDES, usePreferencesStore } from "@/stores/preferences";
import { useToast } from "@/composables/useToast";
import { useInstallApp } from "@/composables/useInstallApp";
import { shareApp } from "@/lib/share";

const open = defineModel("open", { type: Boolean, default: false });

const auth = useAuthStore();
const library = useLibraryStore();
const prefs = usePreferencesStore();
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

    <section class="prefs" aria-labelledby="prefs-title">
      <h3 id="prefs-title" class="prefs__title">Preferences</h3>
      <div class="pref-group">
        <label class="pref">
          <span class="pref__text">
            <strong>Blur to practise</strong>
            <span>Tap a blurred word to peek — it hides again after 5 seconds</span>
          </span>
          <input v-model="prefs.blurEnabled" type="checkbox" role="switch" class="switch" />
        </label>
        <div v-if="prefs.blurEnabled" class="pref pref--sub">
          <span id="blur-side-label" class="pref__text"><strong>Blur</strong></span>
          <div class="segmented" role="radiogroup" aria-labelledby="blur-side-label">
            <button
              v-for="side in BLUR_SIDES"
              :key="side.value"
              type="button"
              role="radio"
              :aria-checked="prefs.blurSide === side.value"
              :class="['segmented__option', { 'is-active': prefs.blurSide === side.value }]"
              @click="prefs.blurSide = side.value"
            >
              {{ side.label }}
            </button>
          </div>
        </div>
      </div>
    </section>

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

.prefs {
  margin-top: 20px;
}

.prefs__title {
  margin: 0 0 8px;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--muted);
}

.pref-group {
  border-radius: var(--radius);
  background: var(--surface-2);
  overflow: hidden;
}

.pref {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  cursor: pointer;
}

.pref--sub {
  border-top: 1px solid var(--border);
  cursor: default;
}

.segmented {
  flex: none;
  display: flex;
  padding: 3px;
  border-radius: 999px;
  background: var(--surface);
  border: 1px solid var(--border);
}

.segmented__option {
  padding: 5px 12px;
  border: none;
  border-radius: 999px;
  background: transparent;
  color: var(--muted);
  font-size: 13px;
  font-weight: 600;
  transition:
    background 0.15s,
    color 0.15s;
}

.segmented__option.is-active {
  background: var(--primary);
  color: var(--primary-ink);
}

.pref__text {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.pref__text strong {
  font-size: 15px;
}

.pref__text span {
  font-size: 13px;
  color: var(--muted);
}

.switch {
  appearance: none;
  flex: none;
  position: relative;
  width: 44px;
  height: 26px;
  margin: 0;
  border-radius: 999px;
  background: var(--border);
  cursor: pointer;
  transition: background 0.2s;
}

.switch::after {
  content: "";
  position: absolute;
  top: 3px;
  left: 3px;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #fff;
  box-shadow: var(--shadow-sm);
  transition: transform 0.2s;
}

.switch:checked {
  background: var(--primary);
}

.switch:checked::after {
  transform: translateX(18px);
}

.switch:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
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
