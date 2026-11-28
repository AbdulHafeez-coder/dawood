import { expect, test } from "@playwright/test";

const product = {
  id: "fabric-wallpaper-3-sheets", slug: "fabric-wallpaper-3-sheets",
  name: "Wallpaper layout fixture", category: "Wall paper sheets", price: 3000,
  img: "/dawood-icon.svg", gallery: ["/dawood-logo.svg"],
  description: Array.from({ length: 45 }, (_, i) => `Wallpaper care and coverage information ${i + 1}.`).join("\n"),
  details: ["Washable surface", "Check wall measurements before ordering"],
  in_stock: true, is_active: true,
};

for (const width of [320, 390, 1280]) test(`purchase stays available with expandable details at ${width}`, async ({ page }) => {
  await page.setViewportSize({ width, height: 844 });
  await page.route("**/rest/v1/**", async route => {
    if (route.request().method() !== "GET") throw new Error("No backend writes in layout tests");
    const isProduct = new URL(route.request().url()).pathname.endsWith("/products");
    const single = route.request().headers().accept?.includes("vnd.pgrst.object");
    await route.fulfill({ json: isProduct ? single ? product : [product] : [], headers: { "content-range": "0-0/1" } });
  });
  await page.goto("/");
  await page.locator(".dm-product-name").getByText(product.name, { exact: true }).first().click();
  await expect(page.getByRole("heading", { level: 1, name: product.name })).toBeVisible();
  const dock = page.getByRole("region", { name: "Product purchase" });
  await expect(dock.getByRole("button", { name: "Buy Now", exact: true })).toBeVisible();
  await expect(page.getByText("Washable surface", { exact: true })).toBeHidden();
  await expect(page.getByText("Wallpaper care and coverage information 1.", { exact: false })).toBeHidden();
  await page.getByText("Description", { exact: true }).click();
  await expect(page.locator(".dm-description")).toBeVisible();
  await page.locator(".dm-description").evaluate(element => window.scrollTo(0, element.getBoundingClientRect().top + scrollY + 300));
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  const dockBox = await dock.boundingBox();
  expect(dockBox!.y + dockBox!.height).toBeLessThanOrEqual(845);
  if (width > 767) {
    const gallery = await page.getByRole("region", { name: "Product gallery" }).boundingBox();
    expect(gallery!.y).toBeGreaterThanOrEqual(0);
    expect(gallery!.y).toBeLessThan(60);
    expect(gallery!.y + gallery!.height).toBeLessThan(dockBox!.y);
  }
  await dock.getByRole("button", { name: "Increase quantity", exact: true }).click();
  const before = await page.evaluate(() => ({ url: location.href, scroll: scrollY }));
  await dock.getByRole("button", { name: "Buy Now", exact: true }).click();
  await expect(page.getByText("Product added to cart successfully.", { exact: true })).toBeVisible();
  expect(page.url()).toBe(before.url);
  expect(Math.abs(await page.evaluate(() => scrollY) - before.scroll)).toBeLessThan(5);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Cart summary" })).toHaveCount(0);
  await dock.getByRole("button", { name: /View Cart/ }).click();
  await expect(page.getByRole("dialog")).toContainText(product.name);
  await page.getByRole("button", { name: "Continue Shopping", exact: true }).click();
  await page.getByText("Customer videos & installation", { exact: true }).click();
  await expect(page.getByRole("region", { name: "Customer video reviews", exact: true })).toBeVisible();
  await dock.screenshot({ path: `scratch/product-purchase-${width}.png` });
});

test("fixed purchase bar guides customers to an available sheet size", async ({ page }) => {
  const sheet = { ...product, id: "pvc-center-table-sheet-waterproof-table-cover", slug: "pvc-center-table-sheet-waterproof-table-cover", name: "Sheet with selectable size" };
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route("**/rest/v1/**", route => {
    const url = new URL(route.request().url());
    const data = url.pathname.endsWith("/products") ? [sheet] : url.pathname.endsWith("/pvc_sheet_sizes") ? [{ size: "45x90", available: 4, price: 1200 }] : [];
    return route.fulfill({ json: route.request().headers().accept?.includes("vnd.pgrst.object") ? data[0] : data, headers: { "content-range": "0-0/1" } });
  });
  await page.goto("/");
  await page.locator(".dm-product-name").getByText(sheet.name, { exact: true }).first().click();
  const dock = page.getByRole("region", { name: "Product purchase" });
  await dock.getByRole("button", { name: "Choose options", exact: true }).click();
  const size = page.getByRole("combobox", { name: "Sheet size", exact: true });
  await expect(size).toBeFocused();
  await expect(size).toHaveValue("");
  await size.selectOption("45x90");
  await expect(dock).toContainText("PKR 1,200");
  await dock.getByRole("button", { name: "Buy Now", exact: true }).click();
  await dock.getByRole("button", { name: /View Cart/ }).click();
  await expect(page.getByRole("dialog")).toContainText("45x90 inches");
});
