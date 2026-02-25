import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests/web",
  timeout: 30000,
  expect: { timeout: 5000 },
  retries: 0,
  reporter: [["html", { open: "never" }]],
  use: {
    baseURL: "http://localhost:8081",
    trace: "on-first-retry",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
  ],
  webServer: {
    command: "npx expo start --web",
    url: "http://localhost:8081",
    reuseExistingServer: true,
    timeout: 120000,
  },
});
