import { test, expect, type Page } from '@playwright/test';
test.setTimeout(120_000);

const products = [
  {id:'test-towel',name:'Test Cotton Towel',category:'Towels',price:1000},
  {id:'test-cup',name:'Test Ceramic Cup',category:'Crockery',price:500},
  {id:'decorative-pvc-center-table-sheet',name:'Decorative Center Table Sheet',category:'Sheets',price:900},
].map(p=>({...p,slug:p.id,description:'Test product',tagline:'',details:[],gallery:[],img:'/dawood-icon.svg',bg:'',rating:0,is_active:true,in_stock:true}));
async function mock(page: Page) {
  await page.route('**/rest/v1/**', async route => {
    const url=new URL(route.request().url());
    if(route.request().method() !== 'GET') throw new Error('Tests must not write to backend');
    let data: unknown=[];
    if(url.pathname.endsWith('/products')) {
      data=products;
      const ids=url.searchParams.get('id');
      if(ids) data=products.filter(p=>ids.includes(p.id));
    } else if(url.pathname.endsWith('/decorative_sheet_sizes')) data=[{size:'36x60',price:900,available:8}];
    if(route.request().headers()['accept']?.includes('vnd.pgrst.object')) data=Array.isArray(data)?data[0]:data;
    await route.fulfill({json:data,headers:{'content-range':`0-2/3`}});
  });
}

for (const viewport of [{ width: 1280, height: 704 }, { width: 390, height: 660 }]) {
  test(`cart prioritizes item rows at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await mock(page);
    await page.addInitScript((product) => {
      localStorage.setItem('maison-terra-cart', JSON.stringify(Array.from({ length: 6 }, (_, index) => {
        const id = `basket-item-${index}`;
        return { id, qty: 1, snapshot: { ...product, id, name: `Cotton Bath Towel - Large ${index + 1}`, original_price: 1250 } };
      })));
    }, products[0]);
    await page.goto('/');
    const productCard = page.locator('.dm-product').filter({ hasText: 'Test Cotton Towel' }).first();
    const buy = productCard.getByRole('button', { name: 'Buy Now', exact: true });
    await expect(buy).toHaveCSS('border-radius', '6px');
    await expect(productCard.locator('.dm-product-photo')).toHaveCSS('border-top-left-radius', '7px');
    await expect(productCard.locator('.dm-product-name')).toHaveCSS('font-size', '16px');
    const buyColor = await buy.evaluate((button) => getComputedStyle(button).backgroundColor);
    await page.getByRole('button', { name: 'Open cart, 6 items' }).click();
    const drawer = page.getByRole('dialog');
    const rows = drawer.getByRole('listitem');
    await expect(rows).toHaveCount(6);
    await expect(rows.nth(viewport.width > 768 ? 3 : 2)).toBeInViewport({ ratio: 0.99 });
    await expect(rows.last()).not.toBeInViewport();
    const checkout = drawer.getByRole('button', { name: 'Checkout', exact: true });
    await expect(checkout).toBeInViewport({ ratio: 0.99 });
    await expect(checkout).toHaveCSS('background-color', buyColor);
    await expect(checkout).toHaveCSS('font-size', '16px');
    await expect(checkout).toHaveCSS('border-radius', '6px');
    await expect(drawer.getByPlaceholder('Promo code')).toBeHidden();
    await drawer.getByText('Promo code', { exact: true }).click();
    await expect(drawer.getByPlaceholder('Promo code')).toBeInViewport({ ratio: 0.99 });
    await rows.last().scrollIntoViewIfNeeded();
    await expect(rows.last()).toBeInViewport({ ratio: 0.99 });
  });
}
for(const width of [390,1280]) test(`continuous cart shopping ${width}`,async({page,browser})=>{
  await page.setViewportSize({width,height:844});
  await mock(page);
  await page.goto('/');
  const first=page.locator('.dm-product').filter({hasText:'Test Cotton Towel'}).first();
  await expect(first.getByRole('button',{name:'Buy Now',exact:true})).toBeVisible();
  await first.scrollIntoViewIfNeeded();
  const before=await page.evaluate(()=>({url:location.href,y:scrollY}));
  await first.getByRole('button',{name:'Buy Now',exact:true}).click();
  await expect(page.getByText('Product added to cart successfully.',{exact:true})).toBeVisible();
  expect(page.url()).toBe(before.url);
  expect(Math.abs(await page.evaluate(()=>scrollY)-before.y)).toBeLessThan(5);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.locator('.dm-product').filter({hasText:'Test Ceramic Cup'}).first().getByRole('button',{name:'Buy Now',exact:true}).click();
  await expect(page.getByRole('button',{name:'Open cart, 2 items'})).toBeVisible();
  await page.screenshot({path:`cart-browse-${width}.png`,fullPage:true});
  if(width<768){await expect(page.getByRole('region',{name:'Cart summary'})).toContainText('PKR 1,200'); await page.getByRole('button',{name:'View Cart',exact:true}).click();}
  else await page.getByRole('button',{name:'Open cart, 2 items'}).click();
  const drawer=page.getByRole('dialog');
  await expect(drawer).toContainText('Test Cotton Towel');
  await expect(drawer).toContainText('Test Ceramic Cup');
  await expect.poll(async()=>{const box=await drawer.boundingBox(); return Math.round(box!.x+box!.width);}).toBeLessThanOrEqual(width); await page.screenshot({path:`cart-drawer-${width}.png`,animations:"disabled"});
  await drawer.getByRole('button',{name:'Increase',exact:true}).first().click();
  await expect(drawer).toContainText('PKR 2,000');
  await drawer.getByRole('button',{name:'Continue Shopping',exact:true}).click();
  await page.reload();
  await expect(page.getByRole('button',{name:'Open cart, 3 items'})).toBeVisible();
  const state=await page.context().storageState();
  const reopened=await browser.newContext({storageState:state,viewport:{width,height:844}});
  const other=await reopened.newPage(); await mock(other); await other.goto('/');
  await expect(other.getByRole('button',{name:'Open cart, 3 items'})).toBeVisible();
  await reopened.close();
  await page.getByRole('button',{name:'Open cart, 3 items'}).click();

  await drawer.getByRole('button',{name:'Checkout',exact:true}).click();

  await expect(page).toHaveURL(/\/checkout/);
  await expect(page.locator('.dm-checkout').getByText('Test Cotton Towel',{exact:true})).toBeVisible();
  await expect(page.locator('.dm-checkout').getByText('Test Ceramic Cup',{exact:true})).toBeVisible();
  await expect(page.getByRole('region',{name:'Cart summary'})).toHaveCount(0);
  await expect(page.locator('.dm-checkout')).toContainText('PKR 2,500');
  await page.screenshot({path:`cart-checkout-${width}.png`,fullPage:true});
});

test('variants, cross-tab updates, navigation and removing the final item',async({page,context})=>{
  await page.setViewportSize({width:390,height:844}); await mock(page); await page.goto('/');
  const card=page.locator('.dm-product').filter({hasText:'Decorative Center Table Sheet'}).first();
  await card.getByRole('button',{name:'Buy Now',exact:true}).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(card.getByRole('button',{name:'Buy Now',exact:true})).toBeDisabled();
  await card.getByLabel('Size',{exact:true}).selectOption('36x60');
  await card.getByLabel('Design',{exact:true}).selectOption('blue');
  await card.getByRole('button',{name:'Buy Now',exact:true}).click();
  await expect(page.getByRole('region',{name:'Cart summary'})).toContainText('PKR 900');
  const second=await context.newPage(); await mock(second); await second.goto('/');
  await expect(second.getByRole('button',{name:'Open cart, 1 items'})).toBeVisible();
  await page.reload();
  await page.getByRole('button',{name:'View Cart',exact:true}).click();
  const drawer=page.getByRole('dialog');
  await expect(drawer).toContainText('36x60 inches'); await expect(drawer).toContainText('Blue');
  await drawer.getByRole('button',{name:'Continue Shopping',exact:true}).click();
  await page.goto('/favorites');
  await expect(page.getByRole('region',{name:'Cart summary'})).toContainText('PKR 900');
  const nav=page.getByRole('navigation',{name:'Mobile Navigation'});
  const bar=page.getByRole('region',{name:'Cart summary'});
  const a=await bar.boundingBox(),b=await nav.boundingBox();
  expect(a!.y+a!.height).toBeLessThanOrEqual(b!.y);
  await page.screenshot({path:'cart-mobile-navigation.png',fullPage:true});
  await page.getByRole('button',{name:'View Cart',exact:true}).click();
  await drawer.getByRole('button',{name:/^Remove /}).click();
  await expect(page.getByRole('region',{name:'Cart summary'})).toHaveCount(0);
  await expect(second.getByRole('button',{name:'Open cart, 0 items'})).toBeVisible();
});

test('network failures do not add products or open the cart',async({page})=>{
  await mock(page); await page.goto('/');
  await page.route('**/rest/v1/products?**',async route=>{
    if(new URL(route.request().url()).searchParams.get('select')==='id,in_stock') await route.abort();
    else await route.fallback();
  });
  const card=page.locator('.dm-product').filter({hasText:'Test Cotton Towel'}).first();
  await card.getByRole('button',{name:'Buy Now',exact:true}).click();
  await expect(page.getByText('Unable to confirm availability. Please retry.',{exact:true})).toBeVisible();
  await expect(page.getByRole('button',{name:'Open cart, 0 items'})).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('discounts, COD review and WhatsApp receipt preserve all products without real submission',async({page})=>{
  await page.setViewportSize({width:390,height:844}); await mock(page);
  let order: any;
  await page.route('**/rest/v1/orders',async route=>{
    order=route.request().postDataJSON(); await route.fulfill({status:201,json:[]});
  });
  await page.addInitScript(()=>{window.open=((url: string)=>{(window as any).__whatsappDraft=url; return null;}) as typeof window.open;});
  await page.goto('/');
  for(const name of ['Test Cotton Towel','Test Ceramic Cup']) await page.locator('.dm-product').filter({hasText:name}).first().getByRole('button',{name:'Buy Now',exact:true}).click();
  await page.getByRole('button',{name:'View Cart',exact:true}).click();
  const drawer=page.getByRole('dialog');
  await drawer.getByText('Promo code', { exact: true }).click();
  await drawer.getByPlaceholder('Promo code').fill('WELCOME10'); await drawer.getByRole('button',{name:'Apply',exact:true}).click();
  await expect(drawer).toContainText('PKR 1,580');
  await drawer.getByRole('button',{name:'Checkout',exact:true}).click();
  await page.getByLabel('Full Name *',{exact:true}).fill('Test Customer');
  await page.getByLabel('WhatsApp Number *',{exact:true}).fill('03000000000');
  await page.getByLabel('City *',{exact:true}).fill('Lahore');
  await page.getByLabel('Complete Delivery Address *',{exact:true}).fill('Test address, do not deliver');
  await page.getByRole('button',{name:'Continue to Review'}).click();
  await expect(page.locator('.dm-checkout')).toContainText('Cash on Delivery');
  await expect(page.locator('.dm-checkout')).toContainText('PKR 1,580');
  await page.getByRole('button',{name:'Confirm & Send via WhatsApp'}).click();
  await expect.poll(()=>page.evaluate(()=>(window as any).__whatsappDraft)).toBeTruthy();
  const url=new URL(await page.evaluate(()=>(window as any).__whatsappDraft));
  expect(url.hostname).toBe('wa.me');
  expect(url.searchParams.get('text')).toContain('Test Cotton Towel');
  expect(url.searchParams.get('text')).toContain('Test Ceramic Cup');
  expect(url.searchParams.get('text')).toContain('1,580');
  expect(order.total).toBe(1580);
});

for (const method of ["Self Pickup", "inDrive Delivery", "Yango Delivery"]) {
  test(`delivery choice carries ${method} to the WhatsApp receipt`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await mock(page);
    await page.route("**/rest/v1/orders", (route) => route.fulfill({ status: 201, json: [] }));
    await page.addInitScript(() => {
      window.open = (url) => {
        if (url) localStorage.setItem("test-whatsapp-draft", String(url));
        return null;
      };
    });
    await page.goto("/");
    const product = page.locator(".dm-product").filter({ hasText: "Test Cotton Towel" }).first();
    await expect(product).toBeVisible();
    await page.getByRole("button", { name: "Delivery options" }).click();
    const picker = page.getByRole("dialog", { name: "Delivery options" });
    await expect(picker).toBeVisible();
    await picker.getByRole("radio", { name: method, exact: true }).check();
    if (method !== "Self Pickup") {
      await picker.getByLabel("Delivery address").fill("Test Street, Walton Road");
    }
    await picker.getByRole("button", { name: "Save delivery option" }).click();
    await expect(page.getByRole("button", { name: "Delivery options" })).toContainText(method);
    await product.getByRole("button", { name: "Buy Now" }).click();
    await page.getByRole("button", { name: "View Cart", exact: true }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Checkout", exact: true }).click();
    await expect(page.getByRole("radio", { name: method, exact: true })).toBeChecked();
    await page.getByLabel("Full Name *", { exact: true }).fill("Test Customer");
    await page.getByLabel("WhatsApp Number *", { exact: true }).fill("03000000000");
    const address = page.getByLabel("Complete Delivery Address *", { exact: true });
    if (method === "Self Pickup") await expect(address).toHaveCount(0);
    else await expect(address).toHaveValue("Test Street, Walton Road");
    await page.getByRole("button", { name: "Continue to Review" }).click();
    await expect(page.locator(".dm-checkout")).toContainText(method);
    await page.getByRole("button", { name: "Confirm & Send via WhatsApp" }).click();
    await expect.poll(() => page.evaluate(() => localStorage.getItem("test-whatsapp-draft"))).toBeTruthy();
    const draft = new URL((await page.evaluate(() => localStorage.getItem("test-whatsapp-draft")))!);
    const receipt = draft.searchParams.get("text");
    expect(receipt).toContain(method);
    expect(receipt).toContain(method === "Self Pickup" ? "Walton Road" : "Rider fare confirmed separately");
    expect(receipt).toContain("PKR 800");
  });
}

test('product detail Add to Cart preserves the page and dismisses the toast', async({page})=>{
  await mock(page); await page.goto('/');
  await page.locator('.dm-product').filter({hasText:'Test Cotton Towel'}).first().locator('.dm-product-name').click();
  await expect(page.locator('h1')).toHaveText('Test Cotton Towel');
  const buy=page.locator('.dm-detail .dm-purchase').getByRole('button',{name:'Add to Cart',exact:true});
  await buy.scrollIntoViewIfNeeded();
  const before=await page.evaluate(()=>({url:location.href,y:scrollY}));
  await buy.click();
  await expect(page.getByText('Product added to cart successfully.',{exact:true})).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(page.url()).toBe(before.url);
  expect(Math.abs(await page.evaluate(()=>scrollY)-before.y)).toBeLessThan(5);
  await expect(page.getByText('Product added to cart successfully.',{exact:true})).toHaveCount(0,{timeout:5000});
  await expect(page.getByRole('button',{name:"Can't Find What You Need?"})).toBeVisible();
  await page.locator('.dm-detail .dm-purchase').getByRole('button',{name:'Buy Now',exact:true}).click();
  await expect(page).toHaveURL(/\/checkout$/);
  await expect(page.locator('.dm-checkout')).toContainText('Test Cotton Towel');
  await expect(page.locator('.dm-checkout')).toContainText('Qty: 2');

});





test('saved cart reload hydrates without replacing the page', async ({page}) => {
  await mock(page);
  await page.goto('/');
  await page.locator('.dm-product').filter({hasText:'Test Cotton Towel'}).first().getByRole('button',{name:'Buy Now',exact:true}).click();
  await expect(page.getByRole('button',{name:'Open cart, 1 items'})).toBeVisible();
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.reload();
  await expect(page.getByRole('button',{name:'Open cart, 1 items'})).toBeVisible();
  expect(errors.filter(message => /hydration/i.test(message))).toEqual([]);
});

test('adding after emptying the mobile cart does not reopen the drawer', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await mock(page); await page.goto('/');
  const buy = page.locator('.dm-product').filter({hasText:'Test Cotton Towel'}).first().getByRole('button',{name:'Buy Now',exact:true});
  await buy.click();
  await page.getByRole('button',{name:'View Cart',exact:true}).click();
  await page.getByRole('dialog').getByRole('button',{name:/^Remove /}).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await buy.click();
  await expect(page.getByRole('button',{name:'Open cart, 1 items'})).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
