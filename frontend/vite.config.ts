import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import checker from "vite-plugin-checker";

export default defineConfig({
  plugins: [
    react(),
    // Shows TypeScript and ESLint errors in the browser overlay during `pnpm dev`.
    checker({
      enableBuild: false,
      typescript: { buildMode: true },
      eslint: { lintCommand: "eslint .", useFlatConfig: true },
    }),
  ],
  server: {
    // The dev server stays private to this machine, out of reach from the network.
    host: "localhost",
    // A fixed, memorable port. Fail instead of silently moving to another one if it's taken.
    port: 9000,
    strictPort: true,
    // Requests to /api go to the API's dev server (api/dev/server.ts, which listens on the fixed port 3000), so the app calls the API
    // on its own origin. The path isn't rewritten: the API's routes start with /api too.
    proxy: {
      "/api": "http://localhost:3000",
    },
  },
  build: {
    // Vite warns at 500 kB per minified chunk. The main chunk is about 736 kB. By the source map, its parts are
    // react-dom 207.5 kB, @mantine/core 117.6 kB, react-router 91.1 kB, zod 83.5 kB, oidc-client-ts 66.8 kB,
    // axios 50.4 kB, and the app's own code 13.5 kB. The libraries are a fixed cost of about 720 kB that every
    // Page needs, so lazy loading by route would move only the app's own code out of this chunk.
    chunkSizeWarningLimit: 800,
  },
  css: {
    preprocessorOptions: {
      scss: {
        // Mantine's "Usage with Sass" setup: every SCSS file gets Mantine's helpers as the `mantine` namespace.
        // The guide builds an absolute path to the helpers. The `@/` alias below finds them too, as in any SCSS file.
        // The guide's `api: "modern-compiler"` is left out: Vite 8 has no `api` option.
        additionalData: '@use "@/styles/mantine" as mantine;',
      },
    },
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
});
