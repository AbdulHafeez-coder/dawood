import { expect, test } from "@playwright/test";

test("Home opens a dedicated Shop and legacy browse URLs still work", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Shop all products", exact: true }).click();
  await expect(page).toHaveURL(/\/shop$/, { timeout: 3_000 });
  await expect(page.getByRole("heading", { level: 1, name: "Shop all" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Make yourself at home." })).toHaveCount(0);
  await page.getByLabel("Sort products").selectOption("price-asc");
  await expect(page).toHaveURL(/\/shop\?.*sort=price-asc/);

  await page.goto("/#shop");
  await expect(page).toHaveURL(/\/shop$/);
  await page.goto("/?q=towel#shop");
  await expect(page).toHaveURL(/\/shop\?q=towel/);
  await expect(page.getByRole("heading", { level: 1, name: /results for.*towel/i })).toBeVisible();
});

test("category filter reset keeps the category route", async ({ page }) => {
  await page.goto("/category/towels?sub=Bath+Towels");
  const filters = page.getByRole("button", { name: "Filters", exact: true });
  await expect(filters).toBeVisible({ timeout: 3_000 });
  await filters.click();
  const panel = page.getByRole("dialog");
  await panel.getByRole("combobox", { name: "Availability" }).selectOption("in");
  await expect(page).toHaveURL(/stock=in/);
  await panel.getByRole("button", { name: "Clear filters", exact: true }).click();
  await expect(page).toHaveURL(/\/category\/towels\?sub=Bath(?:\+|%20)Towels$/);
  await panel.getByRole("button", { name: "Show results", exact: true }).click();
  await expect(filters).toBeVisible();
});

test("mobile sourcing lives in Support and stays out of checkout", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/shop");
  await expect(page.getByRole("navigation", { name: "Mobile Navigation" })).toBeVisible();
  await page.goto("/checkout");
  await expect(
    page.getByRole("button", { name: /request a product|can.t find what you need/i }),
  ).toHaveCount(0);
  await page.goto("/support#product-request");
  await page.getByRole("button", { name: "Request a product", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("price filters survive legacy links with numeric query values", async ({ page }) => {
  await page.goto("/?min=500&max=1000#shop");
  await expect(page.getByRole("heading", { level: 1, name: "Shop all" })).toBeVisible();
  await page.getByRole("button", { name: /Filters/ }).click();
  const panel = page.getByRole("dialog");
  await expect(panel.getByRole("spinbutton", { name: "Minimum price (PKR)" })).toHaveValue("500", {
    timeout: 3_000,
  });
  await expect(panel.getByRole("spinbutton", { name: "Maximum price (PKR)" })).toHaveValue("1000");
});

test("listing cards fill square images and align cart actions across a row", async ({ page }) => {
  const items = [
    {
      id: "portrait-towel",
      slug: "portrait-towel",
      name: "Portrait Cotton Bath Towel 27 × 54 Inches",
      price: 1500,
      original_price: 1900,
      in_stock: true,
      img: "/card-portrait.svg",
    },
    {
      id: "landscape-towel",
      slug: "landscape-towel",
      name: "Bath Towel",
      price: 900,
      in_stock: true,
      img: "/card-landscape.svg",
    },
    {
      id: "unavailable-towel",
      slug: "unavailable-towel",
      name: "Unavailable Towel",
      price: 900,
      in_stock: false,
      img: "",
      gallery: ["/card-landscape.svg"],
    },
  ].map((item) => ({ category: "Towels", is_active: true, gallery: [], ...item }));

  await page.route("**/rest/v1/**", (route) =>
    route.fulfill({
      json: new URL(route.request().url()).pathname.endsWith("/products") ? items : [],
      headers: { "content-range": "0-2/3" },
    }),
  );
  for (const [orientation, width, height] of [
    ["portrait", 300, 400],
    ["landscape", 400, 300],
  ]) {
    await page.route("**/card-" + orientation + ".svg", (route) =>
      route.fulfill({
        contentType: "image/svg+xml",
        body:
          '<svg xmlns="http://www.w3.org/2000/svg" width="' +
          width +
          '" height="' +
          height +
          '"><rect width="100%" height="100%" fill="teal"/></svg>',
      }),
    );
  }

  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/shop");
  const cards = page.locator("#shop .dm-product");
  await expect(cards).toHaveCount(3);
  for (const image of await cards.locator("img.dm-primary").all()) {
    await expect(image).toHaveCSS("object-fit", "cover", { timeout: 3_000 });
    await expect
      .poll(async () => {
        const box = await image.boundingBox();
        return box && Math.abs(box.width - box.height);
      })
      .toBeLessThan(1);
  }
  const unavailable = cards.filter({ hasText: "Unavailable Towel" });
  await expect(unavailable.getByRole("button", { name: "Out of stock" })).toBeDisabled();
  await expect(unavailable.getByText("Out of stock", { exact: true })).toHaveCount(1);
  await expect(unavailable.locator("img.dm-primary")).toHaveAttribute("src", "/card-landscape.svg");

  const actions = cards.getByRole("button", { name: "Add to cart", exact: true });
  await expect(actions).toHaveCount(2);
  for (const [width, columns] of [
    [320, 2],
    [768, 3],
    [1440, 4],
  ]) {
    await page.setViewportSize({ width, height: 800 });
    await expect
      .poll(() =>
        page
          .locator("#shop .dm-product-grid")
          .evaluate((grid) => getComputedStyle(grid).gridTemplateColumns.split(" ").length),
      )
      .toBe(columns);
    const [first, second] = await Promise.all([
      actions.first().boundingBox(),
      actions.last().boundingBox(),
    ]);
    expect(Math.abs(first!.y - second!.y)).toBeLessThan(1);
  }
});

test("cleaning towel card uses the cropped pack photo from its gallery", async ({ page }) => {
  const supplier = "https://static-01.daraz.pk/p/";
  const collage = supplier + "510b12a52f94fad147da070fdbd3f329.jpg";
  const packPhoto = supplier + "054250f109a07f440b92c64e5594af7b.jpg";
  await page.route("**/rest/v1/**", (route) =>
    route.fulfill({
      json: new URL(route.request().url()).pathname.endsWith("/products")
        ? [
            {
              id: "cleaning-pack",
              name: "Yellow Microfiber Cleaning Towels",
              price: 885,
              category: "Towels",
              is_active: true,
              in_stock: true,
              img: collage,
              gallery: [collage, packPhoto],
            },
          ]
        : [],
      headers: { "content-range": "0-0/1" },
    }),
  );
  await page.goto("/shop");
  await expect(page.locator("#shop .dm-primary")).toHaveAttribute("src", packPhoto, {
    timeout: 7_000,
  });
});
