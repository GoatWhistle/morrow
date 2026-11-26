import { defineConfig, devices } from "@playwright/test"

const PORT = 15179
const external = process.env.E2E_BASE_URL
const baseURL = external ?? `http://127.0.0.1:${PORT}`
const apiURL = process.env.API_URL ?? "http://127.0.0.1:8179"
const backend = {
  command:
    "uv run --isolated --frozen --no-default-groups uvicorn app.main:create_app --factory --host 127.0.0.1 --port 8179",
  cwd: "../backend",
  env: { LANGUAGE_MODEL: "none", DECISION_MODEL: "lexical" },
  url: `${apiURL}/api/v1/health`,
  timeout: 120_000,
}
const frontend = {
  command: `npm run dev -- --host 127.0.0.1 --port ${PORT} --strictPort`,
  url: baseURL,
  env: { API_URL: apiURL },
}

export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  workers: 3,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      testIgnore: "**/phone-layout.spec.ts",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
    { name: "android", use: { ...devices["Pixel 7"], defaultBrowserType: "chromium" } },
    { name: "ios", use: { ...devices["iPhone 13"], defaultBrowserType: "webkit" } },
  ],
  ...(external === undefined
    ? { webServer: process.env.API_URL ? [frontend] : [backend, frontend] }
    : {}),
})
