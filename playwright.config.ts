import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  timeout: 30_000,
  retries: 1,
  reporter: "list",
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL || "https://jurismind-one.vercel.app",
    headless: true,
    viewport: { width: 1365, height: 900 },
    trace: "retain-on-failure",
  },
});
