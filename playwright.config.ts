import { defineConfig, devices } from "@playwright/test";
// Match the path compiled into Vite, including GitHub Pages' /gym/ prefix.
const basePath = process.env.VITE_BASE_PATH || "/";
const baseURL = new URL(
  basePath === "./" ? "/" : basePath,
  "http://127.0.0.1:4173",
).href;
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  timeout: 60000,
  use: {
    baseURL,
    locale: "it-IT",
    timezoneId: "Europe/Rome",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "mobile-chromium",
      use: {
        ...devices["iPhone 13 Pro Max"],
        defaultBrowserType: "chromium",
        channel: process.env.CI ? undefined : "chrome",
      },
    },
  ],
  webServer: {
    command: "npm run preview -- --port 4173 --strictPort",
    url: baseURL,
    reuseExistingServer: false,
  },
});
