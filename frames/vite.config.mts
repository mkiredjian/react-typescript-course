import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

// Builds the demos that need a page of their own (media queries, dialogs, Tailwind).
export default defineConfig({
  base: "/demo-frames/",
  plugins: [tailwindcss()],
  css: { preprocessorOptions: { scss: { api: "modern" } } },
  esbuild: { jsx: "automatic" },
  build: {
    outDir: "../docs/public/demo-frames",
    emptyOutDir: true,
    rollupOptions: {
      onwarn(warning, warn) {
        // "use client" has no meaning in these demos
        if (warning.code !== "MODULE_LEVEL_DIRECTIVE") warn(warning);
      },
    },
  },
});
