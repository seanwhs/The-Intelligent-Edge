import { defineConfig, devices } from "@playwright/test";

/**
 * Playwright is only for e2e smoke under tests/e2e.
 * Unit/component tests live under tests/*.test.{ts,tsx} and are run by Vitest.
 * Without an explicit testDir, Playwright's default glob picks up the Vitest
 * files and fails with "Vitest cannot be imported in a CommonJS module".
 *
 * When the site is built with VITE_BASE=/repo-name/ (GitHub Pages), preview
 * serves the app under that path. baseURL is derived from VITE_BASE so CI and
 * local GH-Pages-style builds both hit the correct routes.
 */
const origin = process.env.E2E_ORIGIN ?? "http://127.0.0.1:4173";
const viteBase = process.env.VITE_BASE ?? "/";
// Ensure trailing slash so relative paths like "./reader" resolve under the base.
const pathPrefix =
  viteBase === "/" ? "/" : `/${viteBase.replace(/^\/+|\/+$/g, "")}/`;
const baseURL = `${origin}${pathPrefix}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    trace: "on-first-retry",
    ...devices["Desktop Chrome"],
  },
  // Serve the production build so smoke tests match GitHub Pages behaviour.
  // CI already ran `npm run build` with VITE_BASE before this step.
  webServer: {
    command: "npx vite preview --host 127.0.0.1 --port 4173 --strictPort",
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
