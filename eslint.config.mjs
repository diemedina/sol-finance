import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";
import astro from "eslint-plugin-astro";
export default defineConfig([
  globalIgnores([
    ".astro/**",
    ".next/**",
    "dist/**",
    "node_modules/**",
    "test-results/**",
    "playwright-report/**",
  ]),
  ...tseslint.configs.recommended,
  ...astro.configs.recommended,
]);
