import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { CatalogSearch } from "@/lib/catalog-search";
import {
  crockeryBrowseGroups,
  findTaxonomy,
  taxonomyGroups,
  productPlacement,
} from "@/lib/category-taxonomy.js";
import { publicProducts } from "@/lib/product-queries";
import { supabase } from "@/lib/supabase";
import { rowToProduct, type Product } from "@/lib/shop";
import { useMounted } from "./skeletons";
import "./category-landing.css";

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
    if (!scope || (!preview && !taxonomyGroups.some((group) => group.name === scope))) return;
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
export function CategoryLanding({
  name,
  products,
  loading,
  search,
}: {
  name: string;
  products: Product[];
  loading: boolean;
  search: CatalogSearch;
}) {
  const navigate = useNavigate();
  const mounted = useMounted();
  const collection = collectionSubcategories(name);
  const category = name.toLowerCase();
  const groups =
    name === "Crockery"
      ? crockeryBrowseGroups.map(({ name: groupName, types }) => ({
          name: groupName,
          types: types.filter((type) =>
            collection.some(
              (item) =>
                item.name === type &&
                (loading || type === search.sub || products.some(item.matches)),
            ),
          ),
        }))
      : [{ name: "", types: collection.map((item) => item.name) }];

  const typeSearch = (sub?: string) => ({ ...search, category: undefined, sub, page: undefined });

  return (
    <div className="dm-section dm-category-summary">
      <nav aria-label="Breadcrumb" className="dm-catalog-breadcrumb">
        <Link to="/">Home</Link>
        <span aria-hidden="true">/</span>
        <Link to="/shop">Shop</Link>
      </nav>
      <h1>{name}</h1>
      <label className="dm-category-type-picker">
        Shop by type
        <select
          value={search.sub || ""}
          disabled={!mounted}
          onChange={(event) =>
            void navigate({
              to: "/category/$category",
              params: { category },
              search: typeSearch(event.target.value || undefined),
              resetScroll: false,
            })
          }
        >
          <option value="">All {name.toLowerCase()}</option>
          {groups.map(({ name: label, types }) => {
            const options = types.map((type) => <option key={type}>{type}</option>);
            return label ? (
              <optgroup key={label} label={label}>
                {options}
              </optgroup>
            ) : (
              options
            );
          })}
        </select>
      </label>
      <nav aria-label={name + " subcategories"} className="dm-category-types">
        <Link
          className="dm-category-type"
          to="/category/$category"
          params={{ category }}
          search={typeSearch()}
          aria-current={!search.sub ? "true" : undefined}
          activeOptions={{ exact: true, explicitUndefined: true }}
          resetScroll={false}
        >
          All {name.toLowerCase()}
        </Link>
        {groups.map(
          ({ name: groupName, types }) =>
            types.length > 0 && (
              <div className="dm-category-type-group" key={groupName}>
                {groupName && <h2>{groupName}</h2>}
                <div className="dm-category-type-links">
                  {types.map((type) => (
                    <Link
                      className="dm-category-type"
                      key={type}
                      to="/category/$category"
                      params={{ category }}
                      search={typeSearch(type)}
                      aria-current={search.sub === type ? "true" : undefined}
                      activeOptions={{ exact: true, explicitUndefined: true }}
                      resetScroll={false}
                    >
                      {type}
                    </Link>
                  ))}
                </div>
              </div>
            ),
        )}
      </nav>
    </div>
  );
}
