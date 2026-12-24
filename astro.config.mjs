import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import node from "@astrojs/node";
import pwa from "./integrations/pwa.mjs";

const githubPages = process.env.PUBLIC_DEPLOY_TARGET === "github-pages";

export default defineConfig({
  site: "https://diemedina.github.io",
  base: githubPages ? "/sol-finance/" : "/",
  output: "static",
  integrations: [
    react(),
    pwa(),
    ...(!githubPages
      ? [
          {
            name: "local-market-api",
            hooks: {
              "astro:config:setup": ({ injectRoute }) => {
                for (const route of ["market", "history"]) {
                  injectRoute({
                    pattern: `/api/${route}`,
                    entrypoint: new URL(
                      `./src/api/${route}.ts`,
                      import.meta.url,
                    ),
                    prerender: false,
                  });
                }
              },
            },
          },
        ]
      : []),
  ],
  ...(!githubPages ? { adapter: node({ mode: "standalone" }) } : {}),
  server: { host: "127.0.0.1", port: 3000 },
});
