import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    // recharts (+ d3) is ~370 kB and only the lazy in-app routes import it,
    // so Rollup splits it into its own chunk without help. An explicit
    // manualChunks entry for recharts made Rollup hoist shared helpers into
    // that chunk, and the landing page then preloaded the whole library.
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        // Name the automatic recharts chunk after what it is, not after the
        // first app module Rollup happened to bundle with it.
        chunkFileNames(chunk) {
          return chunk.moduleIds.some((id) => id.includes("node_modules/recharts/"))
            ? "assets/charts-[hash].js"
            : "assets/[name]-[hash].js";
        },
        manualChunks(id) {
          if (/node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom|@remix-run)[\\/]/.test(id)) return "vendor";
          return undefined;
        },
      },
    },
  },
});
