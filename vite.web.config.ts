// The build for a web server: `npm run build` → dist/ (since 2026-12-30, issue #42) and `npm run build:web` → build/, which server/relay.mjs hands out – many files
// (Vercel, GitHub Pages, any static host). Code and every texture are files of their own: the browser fetches a texture only when a
// track needs it and keeps everything in its cache. It does NOT run by double click (file://). `vite.config.ts` (dev server, and the single
// file with `npm run build -- --einzeldatei`) stays untouched.
import path from "path";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
// @ts-expect-error plain JavaScript, shared with tools/build.mjs
import { iconFiles, kitAssets, workerFiles } from "./tools/kitAssets.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  base: "./", // relative addresses: the folder works at a domain root and in any sub-folder (GitHub Pages project page)
  plugins: [kitAssets(), workerFiles(), iconFiles(), react(), tailwindcss()],
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  build: {
    outDir: "build", // (a folder name the sandbox does not count towards its storage limit; git ignores it)
    emptyOutDir: true,
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        // three.js and React change rarely: in chunks of their own they stay in the browser cache when only the game changes
        manualChunks: (id: string) => (id.includes("/node_modules/three/") ? "three" : /\/node_modules\/(react|react-dom|scheduler)\//.test(id) ? "react" : undefined),
      },
    },
  },
  preview: { port: 4173 },
});
