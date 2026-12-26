/**
 * Playwright smoke suite - route rendering, 404 fallback, embedded sandbox,
 * 3D canvas/fallback and a zero console-error gate. CI installs browsers;
 * locally: npx playwright install chromium && npm run e2e.
 *
 * Paths are relative to Playwright's baseURL (see playwright.config.ts),
 * which already includes the Vite base path when VITE_BASE is set for
 * GitHub Pages-style builds.
 */
import { expect, test } from "@playwright/test";

test.describe("portal smoke", () => {
  let consoleErrors: string[] = [];

  test.beforeEach(async ({ page }) => {
    consoleErrors = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => consoleErrors.push(String(err)));
  });

  test("home renders hero and navigation", async ({ page }) => {
    await page.goto("./");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Building AI-Powered IoT Systems");
    await expect(page.getByRole("navigation")).toBeVisible();
  });

  test("reader loads manifest and documents", async ({ page }) => {
    await page.goto("./reader");
    await expect(page.getByPlaceholder(/Search documents/)).toBeVisible();
    await expect(page.getByText(/Pick a document|Welcome to the reader/i).first()).toBeVisible();
  });

  test("live demo embeds the sandboxed app", async ({ page }) => {
    await page.goto("./live-demo");
    await expect(page.getByTitle("EdgeSense Studio sandbox")).toBeVisible();
    await expect(page.getByText(/client-side sandbox mode/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /Reset \/ Sandbox State/ })).toBeVisible();
  });

  test("game shows canvas or explicit fallback (no infinite spinner)", async ({ page }) => {
    await page.goto("./game");
    await page.waitForTimeout(2500);
    const canvas = await page.locator("canvas").count();
    const fallback = await page.getByText(/3D is unavailable|did not mount/i).count();
    expect(canvas > 0 || fallback > 0).toBe(true);
  });

  test("unknown route serves 404 content via SPA fallback", async ({ page }) => {
    await page.goto("./definitely-not-a-route");
    await expect(page.getByText("404")).toBeVisible();
  });

  test("no uncaught page errors on the main routes", async ({ page }) => {
    for (const route of ["./", "./reader", "./downloads", "./library", "./mastery", "./about"]) {
      await page.goto(route);
    }
    expect(consoleErrors).toEqual([]);
  });
});
