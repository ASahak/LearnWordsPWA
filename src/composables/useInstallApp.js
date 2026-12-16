// "Install app" support. Chrome/Edge (Android and desktop) fire `beforeinstallprompt`
// once, early in page load, so the listener is attached from main.js before mount.
// iOS has no prompt: people must use Safari's Share → Add to Home Screen.
import { computed, ref } from "vue";

const deferredPrompt = ref(null);
const installed = ref(false);

const isStandalone = () =>
  window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true;

const isIos = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

export function listenForInstallPrompt() {
  installed.value = isStandalone();
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault(); // show our own button instead of the mini-infobar
    deferredPrompt.value = event;
  });
  window.addEventListener("appinstalled", () => {
    installed.value = true;
    deferredPrompt.value = null;
  });
}

export function useInstallApp() {
  const canPrompt = computed(() => !installed.value && Boolean(deferredPrompt.value));
  const showIosHint = computed(() => !installed.value && isIos());

  async function install() {
    const event = deferredPrompt.value;
    if (!event) return false;
    deferredPrompt.value = null; // a prompt can only be used once
    event.prompt();
    const { outcome } = await event.userChoice;
    return outcome === "accepted";
  }

  return { canPrompt, showIosHint, install };
}
