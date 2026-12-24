import { expect, test } from "@playwright/test";

test("static Pages build loads live data, assets, lab worker and error recovery", async ({
  page,
}) => {
  const errors: string[] = [];
  const failedResources: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => {
    if (response.url().includes("127.0.0.1") && response.status() >= 400)
      failedResources.push(response.url());
  });
  await page.route("https://data-api.binance.vision/api/v3/**", (route) => {
    const url = route.request().url();
    const day = 86400000;
    return route.fulfill({
      json: url.includes("ticker/24hr")
        ? { lastPrice: "60", priceChangePercent: "-2.5" }
        : [0, 1, 2].map((i) => [
            day * i,
            "50",
            "300",
            "40",
            "55",
            "1000",
            day * (i + 1) - 1,
          ]),
    });
  });
  await page.goto("./");
  await expect(
    page.getByRole("img", { name: /Evolución de SOL con cierres/ }),
  ).toBeVisible();
  await expect(page.locator("link[rel=icon]")).toHaveAttribute(
    "href",
    "/sol-finance/solana.svg",
  );
  await expect(
    page.locator('img[src="/sol-finance/solana.svg"]'),
  ).toBeVisible();

  await page.route("**/ticker/24hr?symbol=SOLUSDT", (route) => route.abort());
  await page.reload();
  await expect(
    page.getByText("No pudimos actualizar la cotización. Intentá nuevamente."),
  ).toBeVisible();
  await page.unroute("**/ticker/24hr?symbol=SOLUSDT");
  await page.reload();
  await expect(
    page.getByRole("img", { name: /Evolución de SOL con cierres/ }),
  ).toBeVisible();
  await expect(
    page.getByText("No pudimos actualizar la cotización. Intentá nuevamente."),
  ).toHaveCount(0);

  await page.goto("./laboratorio/");
  await page.getByRole("button", { name: "Ejecutar simulación" }).click();
  await expect(
    page.getByRole("img", { name: /Gráfico interactivo/ }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Volver al portfolio" }).click();
  await expect(page).toHaveURL(/\/sol-finance\/$/);
  expect(failedResources).toEqual([]);
  expect(errors).toEqual([]);
});
