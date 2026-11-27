import { useEffect, useState } from "react";
import {
  ArrowRight,
  Utensils,
  Coffee,
  GlassWater,
  CookingPot,
  Package,
  Wrench,
  Container,
  Brush,
  Zap,
  Archive,
  House,
} from "lucide-react";
import {
  crockeryBrowseGroups,
  findTaxonomy,
  taxonomyGroups,
  productPlacement,
} from "@/lib/category-taxonomy.js";
import { publicProducts } from "@/lib/product-queries";
import { supabase } from "@/lib/supabase";
import { rowToProduct, type Product } from "@/lib/shop";
import { StoreImage } from "./StoreImage";
import "./category-landing.css";

export const collections: Record<string, { title: string; intro: string }> = {
  Sheets: {
    title: "A fresh layer of living.",
    intro: "Table coverings, protective sheets and wallpaper for your everyday spaces.",
  },
  Towels: {
    title: "Everyday rituals, beautifully simple.",
    intro: "Find the right towel for your bathroom, washbasin and daily routine.",
  },
  Crockery: {
    title: "Gather around something lovely.",
    intro:
      "From your morning cup to a table full of guests. Discover pieces for serving, sipping and sharing.",
  },
  Household: {
    title: "Make everyday feel effortless.",
    intro: "Practical kitchen helpers, useful storage and thoughtful essentials for your home.",
  },
  Electronics: {
    title: "Electronics",
    intro: "Electric kettles, juicers, choppers and mixers for everyday kitchen tasks.",
  },
};
const positions: Record<string, number> = { Sheets: 0, Towels: 1, Crockery: 2, Household: 3 };
let categoryImageRequest: Promise<Record<string, string>> | undefined;
function useCategoryImages() {
  const [images, setImages] = useState<Record<string, string>>({});
  useEffect(() => {
    let active = true;
    categoryImageRequest ||= Promise.resolve(
      supabase.from("categories").select("name,image_url"),
    ).then(({ data }) =>
      Object.fromEntries(
        (data || []).filter((c) => c.image_url).map((c) => [c.name, c.image_url!]),
      ),
    );
    categoryImageRequest
      .then((images) => {
        if (active) setImages(images);
      })
      .catch(() => {
        categoryImageRequest = undefined;
      });
    return () => {
      active = false;
    };
  }, []);
  return images;
}
export function CategoryArtwork({ name, eager = false }: { name: string; eager?: boolean }) {
  const images = useCategoryImages();
  const image =
    images[name] ||
    (name === "Electronics" ? "/images/storefront/gadgets-category-800.webp" : undefined);
  if (image)
    return (
      <div className="dm-category-custom">
        <StoreImage src={image} alt={name} loading={eager ? "eager" : "lazy"} />
      </div>
    );
  return (
    <div className="dm-category-art" role="img" aria-label={`${name} lifestyle collection`}>
      <img
        src="/images/storefront/category-editorial.webp"
        alt=""
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        style={{ left: `-${(positions[name] || 0) * 100}%` }}
      />
    </div>
  );
}
export function collectionSubcategories(name: string) {
  const group = taxonomyGroups.find((g) => g.name === name);
  return (group?.subcategories || []).map((sub) => ({
    ...sub,
    matches: (p: Product) =>
      sub.matches(p) ||
      (name === "Sheets" && sub.name === "Wallpaper Sheets" && p.category === "Wall paper sheets"),
  }));
}
function belongs(p: Product, name: string) {
  if (name === "Sheets")
    return [
      "Sheets",
      "Home Sheets & Covers",
      "Textiles",
      "Wall paper sheets",
      "Daining Table Sheets",
    ].includes(p.category);
  if (name === "Towels") return p.category === "Towels";
  if (name === "Electronics") return findTaxonomy(name)?.matches(p) ?? false;
  return productPlacement(p)?.group === name;
}
const collectionPreviewSize = 5;

export function collectionPreview(products: Product[], name: string) {
  const matching = products
    .filter((p) => belongs(p, name) && (name === "Electronics" || !belongs(p, "Electronics")))
    .sort((a, b) => Number(a.in_stock === false) - Number(b.in_stock === false));
  const seenImages = new Set<string>();
  const distinctImages = new Set<Product>();
  for (const product of matching) {
    if (!product.img || seenImages.has(product.img)) continue;
    seenImages.add(product.img);
    distinctImages.add(product);
  }
  return matching
    .sort(
      (a, b) =>
        Number(a.in_stock === false) - Number(b.in_stock === false) ||
        Number(distinctImages.has(b)) - Number(distinctImages.has(a)),
    )
    .slice(0, collectionPreviewSize);
}

// Full active catalog pagination avoids losing matching products after the first API page.
export function useCollection(name?: string, preview = false) {
  const scope = preview ? "home" : name;
  const [state, setState] = useState<{
    name?: string;
    products: Product[];
    loading: boolean;
    error: string;
  }>({ products: [], loading: true, error: "" });
  const [revision, retry] = useState(0);
  useEffect(() => {
    if (!scope || (!preview && !collections[scope])) return;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    let active = true;
    setState({ name: scope, products: [], loading: true, error: "" });
    void (async () => {
      try {
        const products: Product[] = [];
        for (let offset = 0; ; offset += 100) {
          const { data, error } = await publicProducts(supabase)
            .order("created_at", { ascending: false })
            .order("id")
            .range(offset, offset + 99)
            .abortSignal(controller.signal);
          if (error || controller.signal.aborted) throw error || new Error("Timed out");
          products.push(
            ...(data || [])
              .map(rowToProduct)
              .filter((p) => p.is_active === true && (preview || belongs(p, scope))),
          );
          if (!data || data.length < 100) break;
          if (
            preview &&
            taxonomyGroups.every(
              (group) =>
                collectionPreview(products, group.name).filter((p) => p.in_stock !== false)
                  .length === collectionPreviewSize,
            )
          )
            break;
        }
        if (active) setState({ name: scope, products, loading: false, error: "" });
      } catch {
        if (active)
          setState({
            name: scope,
            products: [],
            loading: false,
            error: "Unable to load this collection. Please retry.",
          });
      } finally {
        clearTimeout(timeout);
      }
    })();
    return () => {
      active = false;
      controller.abort();
      clearTimeout(timeout);
    };
  }, [scope, preview, revision]);
  return {
    ...(state.name === scope ? state : { products: [], loading: true, error: "" }),
    refetch: () => retry((n) => n + 1),
  };
}
const subcategoryIcons: Record<string, typeof Utensils> = {
  "Dinner Sets": Utensils,
  "Cups & Mugs": Coffee,
  Glasses: GlassWater,
  "Jugs & Water Sets": GlassWater,
  "Serving & Storage": CookingPot,
  "Serving Dishes": CookingPot,
  "Jars & Food Storage": Container,
  "Kitchen Tools": Wrench,
  "Plastic Kitchen Items": Container,
  "Cleaning Items": Brush,
  "Electric Kettles": Zap,
  "Kitchen Gadgets": Wrench,
  "Storage & Organizers": Archive,
  "Cleaning Essentials": Brush,
  "Home Utility Items": House,
  "Other Household Items": Package,
};
function EmptyCategoryImage({ name, loading }: { name: string; loading: boolean }) {
  const Icon = subcategoryIcons[name] || Package;
  return (
    <div className="dm-subcategory-empty">
      <Icon size={52} strokeWidth={1} aria-label={name} />
      <p>{loading ? "Loading collection…" : "Coming to the collection"}</p>
    </div>
  );
}
export function CategoryLanding({
  name,
  products,
  loading,
  sub,
  onSubcategory,
}: {
  name: string;
  products: Product[];
  loading: boolean;
  sub?: string;
  onSubcategory: (name?: string) => void;
  isFav: (id: string) => boolean;
  toggleFav: (p: Product) => void;
}) {
  const images = useCategoryImages();
  const categories = collectionSubcategories(name).map((s) => {
    const matching = products.filter((p) => s.matches(p));
    return {
      ...s,
      products: matching,
      preview: matching.find((p) => p.img && p.in_stock !== false) || matching.find((p) => p.img),
    };
  });
  const browseGroups =
    name === "Crockery"
      ? crockeryBrowseGroups.map((group) => ({
          name: group.name,
          categories: group.types.flatMap((type) =>
            categories.filter(
              (item) =>
                item.name === type && (loading || item.products.length > 0 || item.name === sub),
            ),
          ),
        }))
      : [{ name: "", categories }];
  return (
    <div className="dm-collection">
      <nav className="dm-collection-nav dm-section" aria-label="Collections">
        <a href="/">Home</a>
        {taxonomyGroups.map((g) => (
          <a
            key={g.name}
            href={`/category/${g.name.toLowerCase()}`}
            aria-current={g.name === name ? "page" : undefined}
          >
            {g.name}
          </a>
        ))}
      </nav>
      <section className="dm-simple-hero" aria-label={`${name} collection`}>
        <div className="dm-simple-hero-copy">
          <p className="dm-eyebrow">EVERYDAY HOME ESSENTIALS</p>
          <h1>{name}</h1>
          <p>{collections[name].intro}</p>
          <a href="#shop">
            Explore collection <ArrowRight size={16} />
          </a>
        </div>
        <CategoryArtwork name={name} eager />
      </section>
      <section className="dm-section dm-collection-discover">
        <div className="dm-section-heading">
          <div>
            <h2 className="dm-collection-title">Shop by type</h2>
          </div>
          <a href="#shop" onClick={() => onSubcategory(undefined)}>
            View all <ArrowRight size={16} />
          </a>
        </div>
        <nav aria-label={`${name} subcategories`} className="dm-subcategory-groups">
          {browseGroups.map(
            (group) =>
              group.categories.length > 0 && (
                <div key={group.name}>
                  {group.name && <h3 className="dm-subcategory-group-title">{group.name}</h3>}
                  <div className="dm-subcategory-links">
                    {group.categories.map((s) => (
                      <a
                        key={s.name}
                        className="dm-subcategory-link"
                        href={`/category/${name.toLowerCase()}?sub=${encodeURIComponent(s.name)}#shop`}
                        aria-current={sub === s.name ? "true" : undefined}
                        onClick={(e) => {
                          if (!e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
                            e.preventDefault();
                            onSubcategory(s.name);
                          }
                        }}
                      >
                        {s.preview || images[`${name} / ${s.name}`] ? (
                          <StoreImage
                            className="dm-subcategory-cover"
                            src={images[`${name} / ${s.name}`] || s.preview!.img}
                            alt={s.name}
                            loading="lazy"
                            sizes="(max-width: 600px) 88px, 120px"
                          />
                        ) : (
                          <EmptyCategoryImage name={s.name} loading={loading} />
                        )}
                        <div className="dm-subcategory-copy">
                          <span className="dm-subcategory-name">{s.name}</span>
                          <p className="dm-subcategory-count">
                            {loading ? "Loading…" : `${s.products.length} products`}
                          </p>
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              ),
          )}
        </nav>
      </section>
    </div>
  );
}
