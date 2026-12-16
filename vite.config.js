import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    vue(),
    VitePWA({
      registerType: "autoUpdate",
      // The previous Vue CLI build registered /service-worker.js. Keeping the
      // same filename lets the new worker replace it on installed devices
      // instead of the old one serving a stale app forever.
      filename: "service-worker.js",
      includeAssets: ["img/icons/*.png", "img/logoNative.png"],
      manifest: {
        name: "LearnWords",
        short_name: "LearnWords",
        description: "Save words, translate them and track what you have learned.",
        theme_color: "#4f46e5",
        background_color: "#f6f6fb",
        display: "standalone",
        orientation: "portrait-primary",
        start_url: "/",
        icons: [
          { src: "/img/icons/android-chrome-192x192.png", sizes: "192x192", type: "image/png" },
          { src: "/img/icons/android-chrome-512x512.png", sizes: "512x512", type: "image/png" },
          {
            src: "/img/icons/android-chrome-maskable-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        navigateFallback: "/index.html",
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  build: {
    // Firestore alone is ~450 kB; keep vendors in their own long-cached chunks.
    chunkSizeWarningLimit: 700,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: "firebase", test: /node_modules[\\/]@?firebase/ },
            { name: "vendor", test: /node_modules/ },
          ],
        },
      },
    },
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "happy-dom",
  },
});
