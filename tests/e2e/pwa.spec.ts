import { expect, test } from "@playwright/test";

test("PWA manifest, icons and scope are installable and the app opens offline without cached prices", async ({
  page,
  context,
  baseURL,
}) => {
  const root = new URL(baseURL!);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await context.route("**/api/market", (route) =>
    route.fulfill({
      json: {
        price: 60,
        ath: 300,
        change: -2.5,
        updatedAt: "2026-12-24T12:00:00.000Z",
      },
    }),
  );
  await context.route("**/api/history", (route) =>
    route.fulfill({
      json: [
        { time: 0, price: 50 },
        { time: 86400000, price: 55 },
      ],
    }),
  );
  await context.route("https://data-api.binance.vision/api/v3/**", (route) =>
    route.fulfill({
      json: route.request().url().includes("ticker")
        ? { lastPrice: "60", priceChangePercent: "-2.5" }
        : [0, 1, 2].map((i) => [
            86400000 * i,
            "50",
            "300",
            "40",
            "55",
            "1000",
            86400000 * (i + 1) - 1,
          ]),
    }),
  );
  await page.goto("./");
  await expect(
    page.getByRole("button", { name: "Actualizar cotización" }),
  ).toBeEnabled();
  const href = await page.locator('link[rel="manifest"]').getAttribute("href");
  const manifest = await (
    await page.request.get(new URL(href!, root).href)
  ).json();
  expect(manifest.display).toBe("standalone");
  expect(manifest.scope).toBe(root.pathname);
  expect(manifest.start_url).toBe(root.pathname);
  expect(manifest.id).toBe(root.pathname);
  for (const icon of manifest.icons) {
    const dimensions = await page.evaluate(async (src: string) => {
      const image = new Image();
      image.src = src;
      await image.decode();
      return `${image.naturalWidth}x${image.naturalHeight}`;
    }, icon.src);
    expect(dimensions).toBe(icon.sizes);
  }
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await expect
    .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
    .toBe(true);
  expect(
    await page.evaluate(
      async () => (await navigator.serviceWorker.getRegistration())?.scope,
    ),
  ).toBe(root.href);
  const client = await context.newCDPSession(page);
  const appManifest = await client.send("Page.getAppManifest");
  expect(appManifest.errors).toEqual([]);
  await expect
    .poll(async () =>
      (
        await client.send("Page.getInstallabilityErrors")
      ).installabilityErrors.filter(
        (error) => error.errorId !== "in-incognito",
      ),
    )
    .toEqual([]);
  await page.getByRole("button", { name: "Editar SOL acumulados" }).click();
  await page.getByLabel("Cantidad de SOL").fill("10");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  const cached = await page.evaluate(async () => {
    const cacheNames = (await caches.keys()).filter((key) =>
      key.startsWith("solfolio:"),
    );
    return (
      await Promise.all(
        cacheNames.map(async (name) =>
          (await (await caches.open(name)).keys()).map(
            (request) => request.url,
          ),
        ),
      )
    ).flat();
  });
  expect(cached.length).toBeGreaterThan(5);
  expect(
    cached.every(
      (url) =>
        new URL(url).origin === root.origin &&
        !new URL(url).pathname.startsWith(`${root.pathname}api/`),
    ),
  ).toBe(true);
  await context.unrouteAll({ behavior: "wait" });
  await client.detach();
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator("#offline-status")).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Detalle de la tenencia" }),
  ).toContainText(/10\s*SOL/);
  await expect(page.getByRole("alert")).toContainText("No pudimos actualizar");
  await expect(
    page
      .getByRole("region", { name: "Resumen del portfolio" })
      .locator("h2")
      .first(),
  ).toContainText("—");
  await page.goto(new URL("laboratorio/", root).href);
  await page.getByRole("button", { name: "Ejecutar simulación" }).click();
  await expect(
    page.getByRole("img", { name: /Gráfico interactivo/ }),
  ).toBeVisible();
  await page.goto(new URL("no-guardado/", root).href);
  await expect(
    page.getByRole("heading", { name: "Estás sin conexión" }),
  ).toBeVisible();
  await context.setOffline(false);
  await expect(page.locator("#offline-status")).toBeHidden();
  expect(errors).toEqual([]);
});
