import { defineConfig } from "@playwright/test";

const port = 43917;
const githubPages = process.env["PUBLIC_DEPLOY_TARGET"] === "github-pages";
export default defineConfig({
  testDir: "./tests/e2e",
  ...(githubPages
    ? { testMatch: ["pages.spec.ts", "pwa.spec.ts"] }
    : { testIgnore: "pages.spec.ts" }),
  use: {
    baseURL: `http://127.0.0.1:${port}${githubPages ? "/sol-finance/" : "/"}`,
    headless: true,
    ...(process.env["PLAYWRIGHT_CHANNEL"]
      ? { channel: process.env["PLAYWRIGHT_CHANNEL"] }
      : {}),
  },
  webServer: {
    command: githubPages
      ? `npx astro preview --host 127.0.0.1 --port ${port} --ignore-lock`
      : `HOST=127.0.0.1 PORT=${port} node ./dist/server/entry.mjs`,
    url: `http://127.0.0.1:${port}${githubPages ? "/sol-finance/" : "/"}`,
    reuseExistingServer: false,
    timeout: 120000,
  },
});
