import { defineConfig } from "vite";

// EdgeSense Studio is embedded by the portal from website/public/app/, so the
// bundle must use relative asset paths ("./") to work from any base URL.
export default defineConfig({
  base: "./",
  build: {
    outDir: "../../website/public/app",
    emptyOutDir: true,
    target: "es2022",
    sourcemap: false,
  },
  server: { port: 5174 },
  test: {
    environment: "jsdom",
    include: ["tests/**/*.test.ts"],
    setupFiles: ["tests/setup.ts"],
  },
});
