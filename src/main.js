import { createApp, watch } from "vue";
import { createPinia } from "pinia";
import App from "./App.vue";
import router from "./router";
import { useAuthStore } from "./stores/auth";
import { useLibraryStore } from "./stores/library";
import { listenForInstallPrompt } from "./composables/useInstallApp";
import "./styles/main.css";

listenForInstallPrompt();

const app = createApp(App);
const pinia = createPinia();
app.use(pinia);

const auth = useAuthStore(pinia);
const library = useLibraryStore(pinia);
watch(
  () => auth.uid,
  (uid) => library.connect(uid),
);

app.use(router);
auth.init();
app.mount("#app");
