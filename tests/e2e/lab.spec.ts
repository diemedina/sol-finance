import { expect, test } from "@playwright/test";
test("runs a worker simulation, keeps edited results explicit and exports provenance", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/laboratorio");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Tu estrategia",
  );
  await page
    .getByLabel("Capital inicial · USDT", { exact: true })
    .fill("20000");
  await page.getByRole("button", { name: "Ejecutar simulación" }).click();
  await expect(
    page.getByRole("img", { name: /Gráfico interactivo/ }),
  ).toBeVisible();
  await expect(page.locator(".chart-footer")).toContainText("ciclos cerrados");
  const holdRow = page
    .getByRole("row")
    .filter({ has: page.getByRole("cell", { name: "Hold", exact: true }) });
  await expect(holdRow).toContainText("20.000");
  const downloadEvent = page.waitForEvent("download");
  await page.getByRole("button", { name: "Descargar resultados" }).click();
  const download = await downloadEvent;
  expect(download.suggestedFilename()).toBe("sol-simulacion-sintetica.json");
  await page.getByLabel("Margen diario · USDT").fill("400");
  await expect(page.getByRole("status")).toContainText("última ejecución");
  await page.getByRole("button", { name: "Guardar configuración" }).click();
  await page.reload();
  await page.getByRole("button", { name: "Recuperar", exact: true }).click();
  await expect(page.getByLabel("Margen diario · USDT")).toHaveValue("400");
  await page.getByLabel("Capital inicial · USDT", { exact: true }).fill("-1");
  await page.getByRole("button", { name: "Ejecutar simulación" }).click();
  await expect(page.locator("p[role=alert]")).toContainText("revisá el valor");
  await page.screenshot({
    path: "/private/tmp/sol-accumulator-desktop.png",
    fullPage: true,
  });
  expect(errors).toEqual([]);
});
test("fits mobile viewport and runs a bearish scenario", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/laboratorio");
  await page.getByLabel("Escenario sintético").selectOption("bear");
  await page.getByRole("button", { name: "Ejecutar simulación" }).click();
  await expect(
    page.getByRole("img", { name: /Gráfico interactivo/ }),
  ).toBeAttached();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "/private/tmp/sol-accumulator-mobile.png",
    fullPage: true,
  });
});
