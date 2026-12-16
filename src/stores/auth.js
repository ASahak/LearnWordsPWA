import { defineStore } from "pinia";
import { computed, ref } from "vue";
import { auth } from "@/firebase/app";
import { resetPassword, signIn, signOutUser, signUp, watchAuth } from "@/firebase/auth";

const toUser = (u) => (u ? { uid: u.uid, email: u.email, displayName: u.displayName } : null);

export const useAuthStore = defineStore("auth", () => {
  const user = ref(null);
  const ready = ref(false);
  let readyPromise = null;

  const uid = computed(() => user.value?.uid ?? null);
  const initials = computed(() => {
    const source = user.value?.displayName || user.value?.email || "";
    return (
      source
        .split(/[\s@._-]+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0].toUpperCase())
        .join("") || "?"
    );
  });

  // Resolves once Firebase has restored the session (or confirmed there is none).
  function init() {
    readyPromise ??= new Promise((resolve) => {
      watchAuth((u) => {
        user.value = toUser(u);
        ready.value = true;
        resolve();
      });
    });
    return readyPromise;
  }

  async function login(email, password) {
    const credential = await signIn(email, password);
    user.value = toUser(credential.user);
  }

  async function register({ name, email, password }) {
    await signUp({ email, password, displayName: name });
    // updateProfile doesn't trigger onAuthStateChanged, so refresh the name here.
    user.value = toUser(auth.currentUser);
  }

  const logout = () => signOutUser();
  const sendReset = (email) => resetPassword(email);

  return { user, uid, ready, initials, init, login, register, logout, sendReset };
});
