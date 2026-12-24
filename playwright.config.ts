import { defineConfig } from "@playwright/test";

const port = 4321;
export default defineConfig({
  testDir: "./tests/e2e",
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    headless: true,
    ...(process.env["PLAYWRIGHT_CHANNEL"]
      ? { channel: process.env["PLAYWRIGHT_CHANNEL"] }
      : {}),
  },
  webServer: {
    command: `HOST=127.0.0.1 PORT=${port} node ./dist/server/entry.mjs`,
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: false,
    timeout: 120000,
  },
});
