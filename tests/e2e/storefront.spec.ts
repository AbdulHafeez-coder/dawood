import { expect, test } from "@playwright/test";
import { waitForCatalog } from "./helpers";

test.describe("storefront", () => {
  test("shop page loads with catalog and no console errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });

    await page.goto("/shop");
    await expect(page.getByRole("heading", { level: 1, name: "Shop all" })).toBeVisible();
    await expect(page.getByRole("button", { name: /open cart, \d+ items/i })).toBeVisible();
    await waitForCatalog(page);

    expect(errors.filter((e) => !/favicon|third-party/i.test(e))).toEqual([]);
  });

  test("search filters the product grid", async ({ page }) => {
    await page.goto("/");
    await waitForCatalog(page);

    const search = page.getByRole("combobox", { name: "Search products" });
    await search.fill("zzzznomatch");
    await search.press("Enter");
    await expect(page).toHaveURL(/\/shop\?q=zzzznomatch$/);
    await expect(page.getByRole("heading", { name: "No products found" })).toBeVisible();
  });
});
