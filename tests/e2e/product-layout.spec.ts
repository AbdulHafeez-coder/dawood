import { expect, test } from "@playwright/test";

const product = {
  id: "fabric-wallpaper-3-sheets", slug: "fabric-wallpaper-3-sheets",
  name: "Wallpaper layout fixture", category: "Wall paper sheets", price: 3000,
  img: "/dawood-icon.svg", gallery: ["/dawood-logo.svg"],
  description: Array.from({ length: 45 }, (_, i) => `Wallpaper care and coverage information ${i + 1}.`).join("\n"),
  details: ["Washable surface", "Check wall measurements before ordering"],
  in_stock: true, is_active: true,
};

for (const width of [320, 390, 1280]) test(`purchase follows button visibility with full-width tabs at ${width}`, async ({ page }) => {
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
  const inlineBuy = page.locator('.dm-detail .dm-purchase').getByRole('button', { name: 'Buy Now', exact: true });
  await inlineBuy.scrollIntoViewIfNeeded();
  await expect(dock).toHaveCount(0);
  await expect(page.locator('.dm-detail-copy .dm-description')).toContainText('Wallpaper care and coverage information 1.');
  await expect(page.locator('.dm-product-contact').getByRole('link', { name: 'Chat on WhatsApp' })).toHaveAttribute('href', /^https:\/\/wa\.me\/\d+$/);
  const tabs = page.getByRole('tablist', { name: 'Product information' });
  await expect(tabs.getByRole('tab')).toHaveCount(3);
  expect(await tabs.evaluate(el => !!el.closest('.dm-detail'))).toBe(false);
  await page.getByRole('tab', { name: 'Details', exact: true }).click();
  await expect(page.getByText('Washable surface', { exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Delivery', exact: true }).click();
  await expect(page.getByRole('link', { name: 'returns policy' })).toBeVisible();
  await page.locator('.dm-description').evaluate(element => window.scrollTo(0, element.getBoundingClientRect().top + scrollY + 300));
  await expect(dock).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  const dockBox = await dock.boundingBox();
  expect(dockBox!.y + dockBox!.height).toBeLessThanOrEqual(845);
  await dock.getByRole("button", { name: "Increase quantity", exact: true }).click();
  const before = await page.evaluate(() => ({ url: location.href, scroll: scrollY }));
  await dock.getByRole("button", { name: "Add to Cart", exact: true }).click();
  await expect(page.getByText("Product added to cart successfully.", { exact: true })).toBeVisible();
  expect(page.url()).toBe(before.url);
  expect(Math.abs(await page.evaluate(() => scrollY) - before.scroll)).toBeLessThan(5);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Cart summary" })).toHaveCount(0);
  await dock.getByRole("button", { name: /View Cart/ }).click();
  await expect(page.getByRole("dialog")).toContainText(product.name);
  await page.getByRole("button", { name: "Continue Shopping", exact: true }).click();
  await page.getByRole("tab", { name: "Reviews", exact: true }).click();
  await expect(page.getByRole("region", { name: "Customer video reviews", exact: true })).toBeVisible();
  await inlineBuy.scrollIntoViewIfNeeded();
  await expect(dock).toHaveCount(0);
  await page.locator('.dm-description').evaluate(element => window.scrollTo(0, element.getBoundingClientRect().top + scrollY + 300));
  await expect(dock).toBeVisible();
  await page.screenshot({ path: `scratch/product-purchase-${width}.png` });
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
  await page.locator('.dm-description').evaluate(element => window.scrollTo(0, element.getBoundingClientRect().top + scrollY + 300));
  await expect(dock).toContainText("PKR 1,200");
  await dock.getByRole("button", { name: "Add to Cart", exact: true }).click();
  await dock.getByRole("button", { name: /View Cart/ }).click();
  await expect(page.getByRole("dialog")).toContainText("45x90 inches");
});

test("wall-size changes select the matching stock, cart item and checkout item", async ({ page, context }) => {
  const larger = { ...product, id: "fabric-wallpaper-4-sheets", slug: "fabric-wallpaper-4-sheets",
    name: "Larger wall package", price: 4800 };
  const sold = { ...product, id: "fabric-wallpaper-2-sheets", slug: "fabric-wallpaper-2-sheets",
    name: "Sold-out wall package", price: 2800, in_stock: false };
  const items = [product, larger, sold];
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route("**/rest/v1/**", (route) => {
    if (route.request().method() !== "GET") throw new Error("No backend writes in layout tests");
    const url = new URL(route.request().url());
    const filter = url.searchParams.get("id") ?? url.searchParams.get("slug");
    const matches = url.pathname.endsWith("/products")
      ? items.filter(item => !filter || filter.includes(item.id))
      : [];
    const single = route.request().headers().accept?.includes("vnd.pgrst.object");
    return route.fulfill({ json: single ? matches[0] ?? null : matches,
      headers: { "content-range": matches.length ? "0-2/3" : "*/0" } });
  });
  await context.route("https://wa.me/**", route => route.fulfill({ body: "WhatsApp test destination" }));
  await page.goto("/");
  await page.locator(".dm-product-name").getByText(product.name, { exact: true }).first().click();
  const picker = page.getByRole("group", { name: /Wall size/ });
  const title = page.getByRole("heading", { level: 1 });
  await picker.getByRole("link", { name: /10 × 10 ft wall.*Sold out/i }).click();
  await expect(title).toHaveText(sold.name);
  await expect(page.locator(".dm-availability")).toHaveText("Out of stock");
  await expect(page.locator(".dm-detail .dm-purchase").getByRole("button", { name: "Out of stock" })).toBeDisabled();
  const largerSize = picker.getByRole("link", { name: /Up to 20 × 10 ft wall/ });
  await largerSize.click();
  await expect(title).toHaveText(larger.name);
  await expect(largerSize).toHaveAttribute("aria-current", "page");
  await expect(page.locator(".dm-detail-copy .dm-price")).toContainText("PKR 4,800");
  await expect(page.locator(".dm-availability")).toHaveText("In stock");
  const chat = page.locator(".dm-product-contact").getByRole("link", { name: "Chat on WhatsApp" });
  const popup = page.waitForEvent("popup");
  await chat.click();
  const whatsapp = await popup;
  await expect(whatsapp).toHaveURL(/^https:\/\/wa\.me\/\d+\/?$/);
  await whatsapp.close();
  const controls = page.locator(".dm-detail .dm-purchase");
  await controls.getByRole("button", { name: "Add to Cart" }).click();
  await expect(page.getByText("Product added to cart successfully.")).toBeVisible();
  await expect(title).toHaveText(larger.name);
  await page.getByRole("button", { name: /Open cart/ }).click();
  await expect(page.getByRole("dialog")).toContainText(larger.name);
  await page.getByRole("button", { name: "Continue Shopping", exact: true }).click();
  await controls.getByRole("button", { name: "Buy Now" }).click();
  await expect(page).toHaveURL(/\/checkout$/);
  await expect(page.locator(".dm-checkout")).toContainText(larger.name);
  await expect(page.locator(".dm-checkout")).toContainText("Qty: 2");
});
