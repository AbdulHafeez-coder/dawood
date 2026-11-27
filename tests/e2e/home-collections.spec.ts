import { expect, test } from "@playwright/test";

test("home shows five shoppable collections with five electronics products", async ({ page }) => {
  const items = [
    ["Dining Table Sheet", "Sheets"],
    ["Cotton Bath Towel", "Towels"],
    ["Coffee Mugs", "Ceramics"],
    ["Storage Basket", "Baskets"],
    ["Manual Choppers", "Household / Kitchen Gadgets"],
    ["Electric Kettle", "Household / Electric Kettles"],
    ["Electric Juicer", "Household / Kitchen Gadgets"],
    ["Electric Chopper", "Household / Kitchen Gadgets"],
    ["Rechargeable Frother", "Household / Kitchen Gadgets"],
    ["Electric Egg Beater", "Household / Kitchen Gadgets"],
    ["Electric Blender", "Household / Kitchen Gadgets"],
  ].map(([name, category], index) => ({
    id: `fixture-${index}`,
    name,
    category,
    price: 1000,
    img: "/dawood-icon.svg",
    is_active: true,
    in_stock: true,
  }));
  await page.route("**/rest/v1/**", (route) => {
    const url = new URL(route.request().url());
    const ids = url.searchParams.get("id");
    const matches = ids ? items.filter((item) => ids.includes(item.id)) : items;
    const products = url.pathname.endsWith("/products");
    return route.fulfill({
      json: products ? matches : [],
      headers: { "content-range": `0-${items.length - 1}/${items.length}` },
    });
  });
  await page.goto("/");
  for (const [category, product] of [
    ["Sheets", "Dining Table Sheet"],
    ["Towels", "Cotton Bath Towel"],
    ["Crockery", "Coffee Mugs"],
    ["Household", "Storage Basket"],
    ["Electronics", "Electric Kettle"],
  ]) {
    const collection = page.getByRole("region", { name: category, exact: true });
    await expect(collection.getByRole("link", { name: product, exact: true }).last()).toBeVisible();
    await expect(collection.getByRole("button", { name: "Buy Now" }).first()).toBeVisible();
  }
  const electronics = page.getByRole("region", { name: "Electronics", exact: true });
  await expect(electronics.locator(".dm-product")).toHaveCount(5);
  await expect(electronics.getByText("Manual Choppers")).toHaveCount(0);
  await electronics.getByRole("button", { name: "Buy Now", exact: true }).first().click();
  await expect(page.getByRole("button", { name: "Open cart, 1 items" })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  const shelf = electronics.locator(".dm-home-collection-grid");
  await expect.poll(() => shelf.evaluate((row) => row.scrollWidth > row.clientWidth)).toBe(true);
  await electronics.locator(".dm-product").last().scrollIntoViewIfNeeded();
  await expect(electronics.locator(".dm-product").last()).toBeInViewport();

  await electronics.getByRole("link", { name: "View all Electronics" }).click();
  await expect(page).toHaveURL(/\/category\/electronics/);
  await expect(page.getByRole("heading", { name: "Electronics", level: 1 })).toBeVisible();
  await expect(page.locator("#shop .dm-product")).toHaveCount(6);
});
