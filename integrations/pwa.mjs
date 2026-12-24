import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

async function filesIn(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((entry) => {
      const path = join(directory, entry.name);
      return entry.isDirectory() ? filesIn(path) : path;
    }),
  );
  return nested.flat();
}

/** Precache the actual build, including hashed chunks, without a runtime dependency. */
export default function pwa() {
  let base = "/";
  return {
    name: "solfolio-pwa",
    hooks: {
      "astro:config:done": ({ config }) => {
        base = `${config.base.replace(/\/$/, "")}/`;
      },
      "astro:build:done": async ({ dir, logger }) => {
        const directory = fileURLToPath(dir);
        const paths = (await filesIn(directory))
          .filter(
            (path) =>
              /\.(html|js|css|woff2?|png|svg|webmanifest)$/.test(path) &&
              !path.endsWith(`${sep}sw.js`),
          )
          .sort();
        const hash = createHash("sha256");
        const urls = [];
        for (const path of paths) {
          const name = relative(directory, path).split(sep).join("/");
          hash.update(name).update(await readFile(path));
          urls.push(base + name.replace(/index\.html$/, ""));
        }
        const version = hash.digest("hex").slice(0, 16);
        const template = await readFile(
          new URL("../scripts/pwa-worker.js", import.meta.url),
          "utf8",
        );
        const constants = `const BASE = ${JSON.stringify(base)};\nconst VERSION = ${JSON.stringify(version)};\nconst PRECACHE = ${JSON.stringify(urls)};\n`;
        await writeFile(join(directory, "sw.js"), constants + template);
        logger.info(
          `PWA: ${urls.length} archivos preparados para uso sin conexión.`,
        );
      },
    },
  };
}
