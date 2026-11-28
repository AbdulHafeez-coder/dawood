import { useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { useProducts, useFavourites } from "@/lib/shop";
import {
  CategoryLanding,
  useCollection,
  collectionSubcategories,
} from "@/components/CategoryLanding";
import { taxonomyGroups } from "@/lib/category-taxonomy.js";
import { ProductCard } from "@/components/ProductCard";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import type { CatalogSearch } from "@/lib/catalog-search";
import { BrowseLayout } from "./BrowseLayout";
import { useMounted } from "./skeletons";
export function StoreCatalog({ fixedCategory }: { fixedCategory?: string }) {
  const mounted = useMounted();
  const rawSearch = useSearch({ strict: false }) as CatalogSearch;
  const search = {
      ...rawSearch,
      category:
        fixedCategory || (rawSearch.category === "Gadgets" ? "Household" : rawSearch.category),
    },
    navigate = useNavigate(),
    [filters, setFilters] = useState(false);
  const { isFav, toggleFav } = useFavourites();
  const collectionName = taxonomyGroups.find((group) => group.name === search.category)?.name;
  const collection = useCollection(collectionName);
  const catalog = useProducts({
    enabled: !collectionName,
    page: search.page || 1,
    pageSize: 24,
    search: search.q,
    category: search.category,
    sort: search.sort,
    stock: search.stock,
    minPrice: search.min,
    maxPrice: search.max,
  });
  const selectedSub = collectionSubcategories(collectionName || "").find(
    (s) => s.name === search.sub,
  );
  const matching = collection.products.filter(
    (p) =>
      (!selectedSub || selectedSub.matches(p)) &&
      (!search.q || (p.name + " " + p.category).toLowerCase().includes(search.q.toLowerCase())) &&
      (!search.stock || (search.stock === "in" ? p.in_stock !== false : p.in_stock === false)) &&
      (!search.min || p.price >= Number(search.min)) &&
      (!search.max || p.price <= Number(search.max)),
  );
  if (search.sort === "price-asc") matching.sort((a, b) => a.price - b.price);
  if (search.sort === "price-desc") matching.sort((a, b) => b.price - a.price);
  const { products, total, loading, error, refetch } = collectionName
    ? {
        ...collection,
        products: matching.slice(((search.page || 1) - 1) * 24, (search.page || 1) * 24),
        total: matching.length,
      }
    : catalog;
  const filtered = !!(
    search.stock ||
    search.min ||
    search.max ||
    (!fixedCategory && search.category)
  );
  const heading = search.q
    ? "Results for “" + search.q + "”"
    : selectedSub?.name || (fixedCategory ? undefined : "Shop all");
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (search.q) headingRef.current?.focus({ preventScroll: true });
  }, [search.q]);

  function updateSearch(next: CatalogSearch, scrollToProducts = false) {
    if (fixedCategory) {
      void navigate({
        to: "/category/$category",
        params: { category: fixedCategory.toLowerCase() },
        search: { ...next, category: undefined },
        hash: scrollToProducts ? "shop" : undefined,
        resetScroll: false,
      });
    } else {
      void navigate({
        to: "/shop",
        search: next,
        resetScroll: scrollToProducts,
      });
    }
  }

  function update(patch: Partial<CatalogSearch>, scrollToProducts = false) {
    updateSearch(
      {
        ...rawSearch,
        ...(patch.category !== undefined ? { sub: undefined } : {}),
        ...patch,
        page: patch.page,
      },
      scrollToProducts,
    );
  }

  const controls = (
    <div className="dm-filter-fields">
      {!fixedCategory && (
        <label>
          Category
          <select
            value={search.category || ""}
            onChange={(e) => update({ category: e.target.value })}
          >
            <option value="">All categories</option>
            {search.category && !collectionName && <option>{search.category}</option>}
            {taxonomyGroups.map((c) => (
              <option key={c.name}>{c.name}</option>
            ))}
          </select>
        </label>
      )}
      <label>
        Availability
        <select value={search.stock || ""} onChange={(e) => update({ stock: e.target.value })}>
          <option value="">All products</option>
          <option value="in">In stock</option>
          <option value="out">Out of stock</option>
        </select>
      </label>
      <label>
        Minimum price (PKR)
        <input
          type="number"
          min="0"
          value={search.min || ""}
          onChange={(e) => update({ min: e.target.value })}
        />
      </label>
      <label>
        Maximum price (PKR)
        <input
          type="number"
          min="0"
          value={search.max || ""}
          onChange={(e) => update({ max: e.target.value })}
        />
      </label>
      <button
        className="dm-button dm-outline"
        onClick={() => updateSearch({ q: search.q, sub: fixedCategory ? search.sub : undefined })}
      >
        Clear filters
      </button>
      <button className="dm-button" onClick={() => setFilters(false)}>
        Show results
      </button>
    </div>
  );
  return (
    <BrowseLayout>
      <main>
        {fixedCategory && (
          <CategoryLanding
            name={fixedCategory}
            products={collection.products}
            loading={collection.loading}
            search={rawSearch}
          />
        )}
        <section id="shop" className="dm-section dm-shop">
          <div className="dm-section-heading">
            {heading &&
              (fixedCategory ? (
                <h2 tabIndex={-1} ref={headingRef}>
                  {heading}
                </h2>
              ) : (
                <h1 tabIndex={-1} ref={headingRef}>
                  {heading}
                </h1>
              ))}
            <span className="dm-result-count" aria-live="polite">
              {loading
                ? "Finding your essentials…"
                : total === 1
                  ? "1 product"
                  : `${total} products`}
            </span>
          </div>
          <div className="dm-toolbar">
            <button
              className="dm-filter-button"
              disabled={!mounted}
              onClick={() => setFilters(true)}
            >
              <SlidersHorizontal size={17} />
              Filters{filtered ? " · Active" : ""}
            </button>
            <label className="dm-sort">
              Sort by
              <select
                aria-label="Sort products"
                disabled={!mounted}
                value={search.sort || "newest"}
                onChange={(e) => update({ sort: e.target.value })}
              >
                <option value="newest">Newest first</option>
                <option value="price-asc">Price: low to high</option>
                <option value="price-desc">Price: high to low</option>
              </select>
            </label>
          </div>
          {error ? (
            <div role="alert" className="dm-empty">
              {error}
              <button className="dm-button" onClick={refetch}>
                Retry
              </button>
            </div>
          ) : loading ? (
            <div className="dm-product-grid" aria-label="Loading products" aria-busy="true">
              {Array.from({ length: 8 }, (_, i) => (
                <div className="dm-skeleton" key={i} />
              ))}
            </div>
          ) : products.length ? (
            <div className="dm-product-grid">
              {products.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  isFavourite={isFav(p.id)}
                  onToggleFav={toggleFav}
                />
              ))}
            </div>
          ) : (
            <div className="dm-empty">
              <h2>No products found</h2>
              <p>Try another search or clear your filters.</p>
              <button className="dm-button" onClick={() => updateSearch({})}>
                {fixedCategory
                  ? "View all " + fixedCategory.toLowerCase() + " products"
                  : "Browse all products"}
              </button>
            </div>
          )}
          {total > 24 && (
            <nav className="dm-pagination" aria-label="Product pages">
              <button
                className="dm-button dm-outline"
                disabled={loading || (search.page || 1) <= 1}
                onClick={() => update({ page: (search.page || 1) - 1 }, true)}
              >
                Previous
              </button>
              <span>
                Page {search.page || 1} of {Math.ceil(total / 24)}
              </span>
              <button
                className="dm-button dm-outline"
                disabled={loading || (search.page || 1) * 24 >= total}
                onClick={() => update({ page: (search.page || 1) + 1 }, true)}
              >
                Next
              </button>
            </nav>
          )}
        </section>
      </main>
      <Sheet open={filters} onOpenChange={setFilters}>
        <SheetContent className="dm-menu-panel overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Filter products</SheetTitle>
            <SheetDescription>
              {fixedCategory
                ? "Filter by availability and price."
                : "Filter by category, availability, and price."}
            </SheetDescription>
          </SheetHeader>
          {controls}
        </SheetContent>
      </Sheet>
    </BrowseLayout>
  );
}
