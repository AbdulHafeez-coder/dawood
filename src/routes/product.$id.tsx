import { isPvcSheet, usePvcSizes } from "@/lib/pvc-sizes";
import { sheetInventory, sheetDesigns } from "@/lib/sheet-inventory.js";
import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Heart, Minus, Plus, ArrowLeft } from "lucide-react";
import { getProductAsync, useProducts, useCart, useFavourites } from "@/lib/shop";
import { assertPurchasable, canPurchase } from "@/lib/product-availability";
import { supabase } from "@/lib/supabase";
import { customerCategory } from "@/lib/storefront-categories";
import { useSettings } from "@/lib/settings";
import { whatsappChatUrl } from "@/lib/whatsapp";
import { formatPKR } from "@/lib/format";
import { toast } from "sonner";
import { StoreHeader } from "@/components/StoreHeader";
import { ProductGallery } from "@/components/ProductGallery";
import { WallpaperSizePicker, WallpaperPackageInfo, isWallpaperPackage } from "@/components/WallpaperPackages";
import { WallpaperInstallations, hasWallpaperInstallations } from "@/components/WallpaperInstallations";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ProductCard } from "@/components/ProductCard";
import { SiteFooter } from "@/components/SiteFooter";
import { LazyCartDrawer } from "@/components/LazyCartDrawer";
export const Route = createFileRoute("/product/$id")({
  loader: async ({ params }) => {
    const product = await getProductAsync(params.id);
    if (!product) throw notFound();
    return { product };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.product.seo_title || loaderData?.product.display_name || "Product"} — Dawood Mart` },
      {
        name: "description",
        content:
          loaderData?.product.seo_description ||
          "Explore home and kitchen essentials at Dawood Mart.",
      },
    ],
  }),
  component: ProductPage,
  notFoundComponent: () => <ProductMessage text="This product is not available." />,
  errorComponent: () => <ProductMessage text="Unable to load this product. Please try again." />,
});
function ProductMessage({ text }: { text: string }) {
  return (
    <div className="storefront">
      <main className="dm-empty">
        <h1>{text}</h1>
        <Link to="/shop" className="dm-button">
          Back to shop
        </Link>
      </main>
      <SiteFooter />
    </div>
  );
}
function ProductPage() {
  const { product: p } = Route.useLoaderData(),
    { addToCart, cartCount, subtotal } = useCart(),
    { isFav, toggleFav } = useFavourites();
  const [cart, setCart] = useState(false),
    [qty, setQty] = useState(1),
    [busy, setBusy] = useState(false);
  const [showPurchaseDock, setShowPurchaseDock] = useState(false);
  const inlinePurchaseRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const controls = inlinePurchaseRef.current;
    if (!controls) return;
    const observer = new IntersectionObserver(([entry]) => {
      setShowPurchaseDock(!entry.isIntersecting);
    });
    observer.observe(controls);
    return () => observer.disconnect();
  }, [p.id]);
  const navigate = useNavigate();
  const { whatsappNumber } = useSettings();
  const optionsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setQty(1);
  }, [p.id]);
  const linked = isPvcSheet(p.id);
  const decorative = sheetInventory(p.id) === 'decorative_sheet_sizes';
  const sizes = usePvcSizes(linked, p.id);
  const [size, setSize] = useState(decorative ? "36x60" : "36x57");
  const [designId, setDesignId] = useState('blue');
  const design = sheetDesigns.find(d => d.id === designId) || sheetDesigns[0];
  useEffect(() => { setSize(decorative ? '36x60' : '36x57'); setDesignId('blue'); }, [p.id, decorative]);
  const variant = linked ? sizes.find(row => row.size === size) : undefined;
  const available = canPurchase(p) && (!linked || !!variant && qty <= variant.available);
  const name = p.display_name || p.name;
  const { products: related } = useProducts({ category: p.category, pageSize: 5 });
  async function purchase(checkout: boolean) {
    if (busy || !available) return;
    setBusy(true);
    try {
      await assertPurchasable(supabase, [p.id]);
      const item = linked && variant ? { ...p, id: p.id + "::" + size + (decorative ? '::' + design.id : ''), price: variant.price, ...(decorative ? { img: p.gallery[sheetDesigns.indexOf(design)] || design.image } : {}) } : p;
      if (addToCart(item, qty, { baseId: p.id, baseName: name, ...(linked ? { variantSize: size, variantSizeLabel: size + " inches" } : {}), ...(decorative ? { variantColor: design.id, variantColorLabel: design.label } : {}) })) {
        if (checkout) await navigate({ to: "/checkout" });
        else toast.success("Product added to cart successfully.", { duration: 2500 });
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Unable to check availability. Please retry.");
    } finally {
      setBusy(false);
    }
  }
  const details = p.details.filter(
    (d) =>
      !/^\s*(brand|source|compare_at_price|seo|tags?|vendor|import|supplier|__video__|video_url)\s*:/i.test(
        d,
      ),
  );
  const purchaseControls = (
    <>
      <div className="dm-quantity">
        <button type="button" aria-label="Decrease quantity" disabled={qty === 1 || busy}
          onClick={() => setQty(q => Math.max(1, q - 1))}><Minus size={16} /></button>
        <span aria-live="polite">{qty}</span>
        <button type="button" aria-label="Increase quantity" disabled={busy || (linked && qty >= (variant?.available ?? 0))}
          onClick={() => setQty(q => q + 1)}><Plus size={16} /></button>
      </div>
      {linked && !variant && canPurchase(p) ? (
        <button type="button" className="dm-button" onClick={() => {
          optionsRef.current?.scrollIntoView({ block: "center", behavior: "auto" });
          optionsRef.current?.querySelector("select")?.focus({ preventScroll: true });
        }}>Choose options</button>
      ) : (
        <>
          {canPurchase(p) && <button type="button" className="dm-button dm-button-secondary"
            disabled={busy || !available} onClick={() => void purchase(false)}>Add to Cart</button>}
          <button type="button" className="dm-button" disabled={busy || !available}
            onClick={() => void purchase(true)}>
            {!canPurchase(p) ? "Out of stock" : !available ? "Unavailable" : busy ? "Please wait…" : "Buy Now"}
          </button>
        </>
      )}
    </>
  );
  return (
    <div className="storefront dm-detail-page">
      <StoreHeader onOpenCart={() => setCart(true)} />
      <main>
        <nav className="dm-breadcrumb" aria-label="Breadcrumb">
          <Link to="/shop">
            <ArrowLeft size={16} />
            Shop
          </Link>
          <span>/</span>
          <a href={(decorative || p.category === "Wall paper sheets") ? `/category/sheets?sub=${encodeURIComponent(p.tagline)}#shop` : `/shop?category=${encodeURIComponent(customerCategory(p.category))}`}>
            {(decorative || p.category === "Wall paper sheets") ? `Sheets / ${p.tagline}` : customerCategory(p.category)}
          </a>
        </nav>
        <section className="dm-detail">
          <ProductGallery key={p.id + (decorative ? designId : '')} images={decorative ? [p.gallery[sheetDesigns.indexOf(design)] || design.image, p.img, ...p.gallery] : [p.img, ...(p.gallery ?? [])]} video={p.video} name={name} />
          <div className="dm-detail-copy">
            <h1>{name}</h1>
            <div className="dm-price">
              <strong>{formatPKR(variant?.price ?? p.price)}</strong>
              {p.original_price && p.original_price > p.price ? (
                <del>{formatPKR(p.original_price)}</del>
              ) : null}
            </div>
            {isWallpaperPackage(p.id) && <WallpaperSizePicker product={p} />}
            <div ref={optionsRef} className="dm-product-options">
            <>{linked && <label>Sheet size <select className="dm-field" value={variant ? size : ""} onChange={e => { setSize(e.target.value); setQty(1); }}><option value="" disabled>Choose size</option>{sizes.map(row => <option key={row.size} value={row.size} disabled={row.available < 1}>{row.size.replace("x"," × ")} inches{row.available < 1 ? " — Sold out" : ""}</option>)}</select></label>}</>
            {decorative && <fieldset style={{border:0,padding:0,margin:'16px 0'}}><legend>Choose your design / ڈیزائن منتخب کریں</legend><div style={{display:'flex',gap:8,flexWrap:'wrap'}}>{sheetDesigns.map((d,i) => <button key={d.id} type="button" aria-pressed={designId === d.id} onClick={() => setDesignId(d.id)} style={{width:82,padding:4,border:designId === d.id ? '2px solid #49735b' : '1px solid #ddd',borderRadius:8}}><img src={p.gallery[i] || d.image} alt={d.label} loading="lazy" style={{width:'100%',aspectRatio:'1',objectFit:'cover'}}/><span>{d.label}</span></button>)}</div><p>36 × 60 inches / 3 × 5 feet · One sheet</p></fieldset>}
            </div>
            <p className="dm-availability" role="status">
              {linked && variant && canPurchase(p) ? variant.available + (decorative ? " available — shared stock for Center Table & Dastarkhwan" : " available") : linked && !variant && canPurchase(p) ? "Select a sheet size" : available ? "In stock" : "Out of stock"}
            </p>
            <div className="dm-purchase" ref={inlinePurchaseRef}>
              {purchaseControls}
            </div>
            <div className="dm-product-contact">
              <a className="dm-button dm-button-whatsapp" href={whatsappChatUrl(whatsappNumber)}
                target="_blank" rel="noopener noreferrer">Chat on WhatsApp</a>
              <button type="button" className="dm-icon dm-outline" aria-label="Save to favourites"
                aria-pressed={isFav(p.id)} onClick={() => toggleFav(p)}>
                <Heart size={20} fill={isFav(p.id) ? "currentColor" : "none"} />
              </button>
            </div>
            {p.description && <div className="dm-product-description">
              <h2>Description</h2>
              <p className="dm-description">{p.description}</p>
            </div>}
          </div>
        </section>
        <Tabs key={p.id} defaultValue="details" className="dm-product-information">
          <TabsList aria-label="Product information" className="dm-information-tabs">
            <TabsTrigger value="details">Details</TabsTrigger>
            <TabsTrigger value="delivery">Delivery</TabsTrigger>
            {(hasWallpaperInstallations(p) || decorative) && <TabsTrigger value="media">{hasWallpaperInstallations(p) ? 'Reviews' : 'Photos'}</TabsTrigger>}
          </TabsList>
          <TabsContent value="details" className="dm-information-panel">
            {details.length > 0 ? <ul>{details.map((d, i) => <li key={i}>{d}</li>)}</ul> : <p>Contact us for more product information.</p>}
            {isWallpaperPackage(p.id) && <WallpaperPackageInfo />}
          </TabsContent>
          <TabsContent value="delivery" className="dm-information-panel">
            <p>View our <Link to="/shipping">delivery information</Link> and{' '}
              <Link to="/returns">returns policy</Link>. Need help?{' '}
              <Link to="/support">Contact Dawood Mart</Link>.</p>
          </TabsContent>
          {(hasWallpaperInstallations(p) || decorative) && <TabsContent value="media" className="dm-information-panel dm-installation-details">
            {decorative && <><p>Product styling photos supplied by Dawood Mart. These are not customer reviews. Table and accessories are not included.</p><div className="dm-installed-photos">{[...new Set([p.img,...p.gallery])].map((src,i) => <img key={src} src={src} alt={`Table sheet installed view ${i+1}`} loading="lazy" />)}</div></>}
            {hasWallpaperInstallations(p) && <WallpaperInstallations />}
          </TabsContent>}
        </Tabs>
        {related.some((r) => r.id !== p.id) && (
          <section className="dm-section dm-related-products">
            <div className="dm-section-heading">
              <h2>A little more to discover.</h2>
            </div>
            <div className="dm-product-grid">
              {related
                .filter((r) => r.id !== p.id)
                .slice(0, 4)
                .map((r) => (
                  <ProductCard
                    key={r.id}
                    product={r}
                    isFavourite={isFav(r.id)}
                    onToggleFav={toggleFav}
                  />
                ))}
            </div>
          </section>
        )}
      </main>
      <SiteFooter />
      {showPurchaseDock && <section className="dm-product-dock" aria-label="Product purchase">
        <div className="dm-dock-product">
          <span className="dm-dock-name">{name}</span>
          <strong>{formatPKR((variant?.price ?? p.price) * qty)}</strong>
          <span className="dm-dock-selection">{linked && variant ? `${size.replace("x", " × ")} inches${decorative ? ` · ${design.label}` : ""}` : `${qty} ${qty === 1 ? "item" : "items"}`}</span>
        </div>
        <div className="dm-purchase dm-dock-controls">{purchaseControls}</div>
        {cartCount > 0 && <button type="button" className="dm-button dm-button-secondary dm-dock-cart" onClick={() => setCart(true)}>
          <span>View Cart ({cartCount})</span><strong>{formatPKR(subtotal)}</strong>
        </button>}
      </section>}
      <LazyCartDrawer open={cart} onClose={() => setCart(false)} />
    </div>
  );
}
