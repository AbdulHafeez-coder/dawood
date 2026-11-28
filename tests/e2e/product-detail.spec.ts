import { expect, test } from "@playwright/test";
import { waitForCatalog } from "./helpers";

test("wallpaper installations show charges and both videos and retain the school photos", async ({
  page,
}) => {
  const wallpaper = {
    id: "test-wallpaper-sheet",
    slug: "test-wallpaper-sheet",
    name: "Test Wallpaper Sheet",
    category: "Wall paper sheets",
    price: 950,
    img: "/dawood-icon.svg",
    description: "Wallpaper fixture",
    details: [],
    gallery: [],
    is_active: true,
    in_stock: true,
  };
  await page.route("**/rest/v1/**", (route) => {
    const isProduct = new URL(route.request().url()).pathname.endsWith("/products");
    const single = route.request().headers().accept?.includes("vnd.pgrst.object");
    return route.fulfill({
      json: isProduct ? (single ? wallpaper : [wallpaper]) : [],
      headers: { "content-range": "0-0/1" },
    });
  });
  await page.goto("/");
  await page.locator(".dm-product-name").getByText(wallpaper.name, { exact: true }).first().click();
  await expect(page.getByRole("heading", { level: 1, name: wallpaper.name })).toBeVisible();

  await page.getByText("Customer videos & installation", { exact: true }).click();
  const pricing = page.getByRole("region", { name: "Wallpaper installation charges" });
  await expect(pricing).toContainText("PKR 10 per sq ft");
  await expect(pricing).toContainText("One 10 × 10 ft wall costs PKR 1,000 in labour.");
  await expect(pricing).toContainText("Installation for a 300 sq ft roll");
  await expect(pricing).toContainText("PKR 2,500 fixed per roll");
  await expect(pricing).toContainText("Within 5 km of Walton Road, Lahore. No extra fuel charge.");
  await expect(pricing).toContainText("More than 5 km from Walton Road, within Lahore");
  await expect(pricing).toContainText("installation labour plus round-trip transport fare");

  const reviews = page.getByRole("region", { name: "Customer video reviews" });
  await expect(reviews.locator("video")).toHaveCount(2);
  for (const video of await reviews.locator("video").all()) {
    await expect(video).toHaveAttribute("preload", "none");
    await expect(video).toHaveAttribute("poster", /customer-review-.*\.jpg$/);
    await expect(video).toHaveJSProperty("controls", true);
    const response = await page.request.get(await video.getAttribute("src") as string);
    expect(response.ok()).toBe(true);
    expect(response.headers()["content-type"]).toContain("video/mp4");
  }
  await expect(reviews).toContainText("Striped wallpaper");
  await expect(reviews).toContainText("Marble wallpaper");
  const gallery = page.getByRole("region", { name: "Customer installation videos" });
  const videos = gallery.locator("video");
  await expect(videos).toHaveCount(2);
  const sources = await videos.evaluateAll((players) =>
    players.map((player) => (player as HTMLVideoElement).src),
  );
  expect(new Set(sources).size).toBe(2);
  for (const source of sources) {
    const response = await page.request.get(source, { headers: { Range: "bytes=0-31" } });
    expect(response.ok()).toBe(true);
    expect(response.headers()["content-type"]).toContain("video/mp4");
    expect((await response.body()).subarray(4, 8).toString()).toBe("ftyp");
  }

  for (const video of await videos.all()) {
    await expect(video).toHaveJSProperty("controls", true);
    // Playwright's bundled Chromium may omit proprietary H.264/AAC decoding.
    const supportsMp4 = await video.evaluate((player: HTMLVideoElement) =>
      player.canPlayType('video/mp4; codecs="avc1.42001E, mp4a.40.2"'),
    );
    if (supportsMp4) {
      await video.scrollIntoViewIfNeeded();
      await video.evaluate(async (player: HTMLVideoElement) => {
        player.muted = true;
        await player.play();
      });
      await expect
        .poll(() => video.evaluate((player: HTMLVideoElement) => player.currentTime))
        .toBeGreaterThan(0);
      await video.evaluate((player: HTMLVideoElement) => player.pause());
    }
  }
  await expect(
    page.getByRole("img", { name: /Dawood Mart school wallpaper installation/ }),
  ).toHaveCount(20);
});

test("product detail page shows gallery, variants and add to cart", async ({ page }) => {
  await page.goto("/");
  const first = await waitForCatalog(page);
  await first.click();

  await expect(page).toHaveURL(/\/product\//);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator("main img, img").first()).toBeVisible();

  // Add to cart is gated until a size and a colour are picked.
  const addButton = page.getByRole("button", { name: /select size & colour|add to cart/i });
  await expect(addButton).toBeVisible();
  await expect(page.getByRole("button", { name: /select size & colour/i })).toBeDisabled();

  await page.locator("button[aria-pressed]").first().click(); // first size chip
  await page.locator("button[aria-label][aria-pressed]").first().click(); // first colour swatch

  const enabled = page.getByRole("button", { name: /add to cart/i });
  await expect(enabled).toBeEnabled();
  await enabled.click();

  await expect(page.locator('button[aria-label="Cart"]').first()).toBeVisible();
});
