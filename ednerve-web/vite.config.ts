import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),

    VitePWA({
      registerType: "prompt",

      includeAssets: [
        "favicon.svg",
        "icons/apple-touch-icon.png",
        "icons/favicon-16x16.png",
        "icons/favicon-32x32.png",
      ],

      manifest: {
        id: "/",
        name: "OolaEdNerve ERP",
        short_name: "EdNerve",
        description:
          "OolaEdNerve - An intelligent, integrated higher education ERP platform.",
        theme_color: "#081A2E",
        background_color: "#ffffff",
        display: "standalone",
        orientation: "any",
        start_url: "/",
        scope: "/",
        icons: [
          {
            src: "/icons/icon-192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "/icons/icon-512.png",
            sizes: "512x512",
            type: "image/png",
          },
          {
            src: "/icons/icon-512-maskable.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },

      workbox: {
        globPatterns: [
          "**/*.{js,css,html,ico,png,svg,woff,woff2}",
        ],
        // Do not add runtime caching rules for authenticated ERP APIs.
        runtimeCaching: [],
        navigateFallback: "index.html",
        // Exclude Laravel/API routes from the SPA navigation fallback.
        navigateFallbackDenylist: [/^\/api\//],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: false,
      },

      devOptions: {
        enabled: false,
      },
    }),
  ],
});
