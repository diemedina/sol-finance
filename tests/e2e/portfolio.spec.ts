import { expect, test } from "@playwright/test";

async function mockMarket(page: import("@playwright/test").Page) {
  await page.route("**/api/market", (route) =>
    route.fulfill({
      json: {
        price: 60,
        ath: 300,
        change: -2.5,
        updatedAt: "2026-12-23T12:00:00.000Z",
      },
    }),
  );
  await page.route("**/api/history", (route) =>
    route.fulfill({
      json: Array.from({ length: 366 }, (_, index) => ({
        time: Date.UTC(2025, 11, 22 + index),
        price: 50 + index / 40,
      })),
    }),
  );
}

test("preserves the planned portfolio, edits totals and restores keyboard focus", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await mockMarket(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Mi portfolio de SOL",
  );
  const edit = page.getByRole("button", { name: "Editar SOL acumulados" });
  await edit.click();
  await expect(page.getByLabel("Cantidad de SOL")).toBeFocused();
  await page.getByLabel("Cantidad de SOL").fill("10");
  await page.getByLabel("Capital invertido (USD)").fill("500");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(edit).toBeFocused();
  const summary = page.getByRole("region", { name: "Resumen del portfolio" });
  await expect(summary).toContainText("600,00");
  await expect(summary).toContainText("3.000,00");
  await expect(summary).toContainText("20.00%");
  await page.reload();
  await expect(summary).toContainText("600,00");
  await page.getByRole("button", { name: "Editar capital invertido" }).click();
  await expect(page.getByLabel("Capital invertido (USD)")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(
    page.getByRole("button", { name: "Editar capital invertido" }),
  ).toBeFocused();
  const chart = page.getByRole("region", { name: "Gráficos del portfolio" });
  await expect(
    chart.getByText("Última cotización", { exact: true }),
  ).toBeVisible();
  for (const period of ["7D", "30D", "90D", "1A"]) {
    await chart.getByRole("button", { name: period, exact: true }).click();
    await expect(
      chart.getByRole("button", { name: period, exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
  }
  await chart.getByRole("slider").focus();
  await page.keyboard.press("Home");
  await expect(chart.getByRole("slider")).toHaveAttribute(
    "aria-valuetext",
    /Cierre/,
  );
  expect(errors).toEqual([]);
});

test("fits a phone and keeps the four values compact", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockMarket(page);
  await page.goto("/");
  await expect(
    page.getByRole("region", { name: "Resumen del portfolio" }),
  ).toContainText("0,00");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  const details = await page
    .getByRole("region", { name: "Detalle de la tenencia" })
    .boundingBox();
  expect(details!.y + details!.height).toBeLessThan(844);
  await page.screenshot({
    path: "/private/tmp/trading-sol-astro-mobile.png",
    fullPage: true,
  });
});

test("keeps the last quote on failure and recovers on refresh", async ({
  page,
}) => {
  await mockMarket(page);
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "Actualizar cotización" }),
  ).toBeEnabled();
  await page.route("**/api/market", (route) =>
    route.fulfill({ status: 503, json: { error: "Unavailable" } }),
  );
  await page.getByRole("button", { name: "Actualizar cotización" }).click();
  await expect(page.getByRole("alert")).toContainText(
    "Se conserva la última cotización",
  );
  await mockMarket(page);
  await page.getByRole("button", { name: "Actualizar cotización" }).click();
  await expect(page.getByRole("alert")).toHaveCount(0);
});
