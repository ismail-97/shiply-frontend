import { defineConfig, devices } from "@playwright/test";
import { BACKEND_URL, FRONTEND_URL } from "./e2e/env";

// Browser tests of the whole app. They start their own backend (from ../backend, on a database
// only they use) and frontend on separate ports, so a running dev setup is left alone. See README.
export default defineConfig({
  testDir: "./e2e",
  // One database and one seeded company: tests run one after another.
  workers: 1,
  forbidOnly: !!process.env.CI,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [["list"]],
  use: { ...devices["Desktop Chrome"], baseURL: FRONTEND_URL, trace: "retain-on-failure" },
  webServer: [
    {
      command: "node e2e/start-backend.mjs",
      url: `${BACKEND_URL}/health/ready`,
      timeout: 180_000,
      reuseExistingServer: false,
    },
    {
      command: "pnpm build && pnpm exec next start -p 3101",
      url: `${FRONTEND_URL}/en/login`,
      env: { BACKEND_URL, NEXT_PUBLIC_SOCKET_URL: BACKEND_URL },
      timeout: 300_000,
      reuseExistingServer: false,
    },
  ],
});
