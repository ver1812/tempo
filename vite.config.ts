import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
export default defineConfig({
  plugins: [
    VitePWA({
      manifest: {
        name: "Tempo — Clock & Focus",
        short_name: "Tempo",
        display: "standalone",
        background_color: "#101113",
        theme_color: "#101113",
        start_url: "/",
        scope: "/",
        icons: [192, 512].map((n) => ({
          src: "/icon-" + n + ".png",
          sizes: n + "x" + n,
          type: "image/png",
          purpose: "any maskable",
        })),
        shortcuts: ["Timer", "Pomodoro", "Stopwatch"].map((name) => ({
          name,
          url: "/#/" + name.toLowerCase(),
        })),
      },
      workbox: {
        globPatterns: ["**/*.{html,css,js,png,woff2,webmanifest}"],
        navigateFallback: "/index.html",
      },
    }),
  ],
});
