import { defineConfig, devices } from "@playwright/test";

// End-to-end tests drive the real web app and API against a freshly seeded local database.
// They run one at a time because they share that database. CE-26 runs them in CI against
// each pull request's preview; until then, run them with `pnpm --filter @clean-exit/web e2e`.
export default defineConfig({
  testDir: "e2e",
  workers: 1,
  fullyParallel: false,
  reporter: "list",
  use: { baseURL: "http://localhost:5173", trace: "off" },
  // Tests tagged @phone or @desktop cover a layout that only exists at that size.
  projects: [
    { name: "phone", use: { ...devices["Pixel 7"] }, grepInvert: /@desktop/ },
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } },
      grepInvert: /@phone/,
    },
  ],
  webServer: {
    command: "pnpm db:reset && pnpm dev",
    cwd: "../..",
    url: "http://localhost:5173",
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
