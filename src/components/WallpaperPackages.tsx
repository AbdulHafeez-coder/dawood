import { Link } from "@tanstack/react-router";
import { useProducts, type Product } from "@/lib/shop";
import { useEffect, useRef } from "react";
import { canPurchase } from "@/lib/product-availability";

const packages = [
  { id: "fabric-wallpaper-1-sheet", label: "5 × 10 ft wall", sheets: 1 },
  { id: "fabric-wallpaper-2-sheets", label: "10 × 10 ft wall", sheets: 2 },
  { id: "fabric-wallpaper-3-sheets", label: "Up to 15 × 10 ft wall", sheets: 3 },
  { id: "fabric-wallpaper-4-sheets", label: "Up to 20 × 10 ft wall", sheets: 4 },
  { id: "fabric-wallpaper-8-sheets", label: "10 × 10 ft room · 10 ft high", sheets: 8 },
  { id: "fabric-wallpaper-half-wall-10", label: "Half wall · up to 10 ft long × 5 ft high", sheets: 1 },
  { id: "fabric-wallpaper-half-wall-20", label: "Half wall · over 10 to 20 ft long × 5 ft high", sheets: 2 },
  { id: "fabric-wallpaper-half-room-10", label: "Half room · 10 × 10 ft · 5 ft high", sheets: 4 },
  { id: "fabric-wallpaper-half-room-13", label: "Half room · 10 × 11–13 ft · 5 ft high", sheets: 5 },
];

const chinaPackages = packages.slice(0, 4).map((pack) => ({
  ...pack,
  id: `china-${pack.id}`,
}));

export function isWallpaperPackage(id: string) {
  return [...packages, ...chinaPackages].some((pack) => pack.id === id);
}

export function WallpaperSizePicker({ product }: { product: Product }) {
  const availablePackages = product.id.startsWith("china-") ? chinaPackages : packages;
  const { products } = useProducts({ ids: availablePackages.map((pack) => pack.id), pageSize: availablePackages.length });
  const rowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const row = rowRef.current;
    const selected = row?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!row || !selected) return;
    if (selected.offsetLeft < row.scrollLeft) row.scrollLeft = selected.offsetLeft;
    const right = selected.offsetLeft + selected.offsetWidth;
    if (right > row.scrollLeft + row.clientWidth) row.scrollLeft = right - row.clientWidth;
  }, [product.id, products.length]);

  return (
    <fieldset className="dm-wall-size">
      <legend>Wall size · دیوار کا سائز</legend>
      <div className="dm-wall-size-row" ref={rowRef}>
        {availablePackages.map((pack) => {
          const current = pack.id === product.id;
          const item = current ? product : products.find((p) => p.id === pack.id);
          if (!item) return null;
          return (
            <Link key={pack.id} to="/product/$id" params={{ id: item.slug || item.id }}
              resetScroll={false} aria-current={current ? "page" : undefined} className="dm-wall-size-option">
              <span>{pack.label}</span>
              <small>{pack.sheets} {pack.sheets === 1 ? "sheet" : "sheets"}{canPurchase(item) ? "" : " · Sold out"}</small>
            </Link>
          );
        })}
      </div>
    </fieldset>
  );
}

export function WallpaperPackageInfo() {
  return (
    <section aria-label="Wallpaper coverage and glue" className="dm-wallpaper-coverage">
      <h2>Coverage &amp; glue</h2>
      <p>Each sheet is 5 × 10 ft. Half-wall sheets cover 10 ft horizontally at 5 ft high; check pattern direction before fitting. / ہر شیٹ 5 × 10 فٹ؛ ہاف وال کی اونچائی 5 فٹ ہے۔</p>
      <p>Coverage before trimming and pattern matching. Uneven walls may need extra material. Room package covers four walls, excluding the ceiling. / کٹنگ اور ڈیزائن ملانے کے لیے اضافی شیٹ لگ سکتی ہے۔</p>
      <p>Glue sold separately · گلو الگ خریدیں</p>
      <div className="dm-wallpaper-glue">
        <Link to="/product/$id" params={{ id: "wallpaper-glue-500g" }}>Wallpaper glue · 500g</Link>
        <Link to="/product/$id" params={{ id: "wallpaper-glue-1kg" }}>Wallpaper glue · 1kg</Link>
      </div>
    </section>
  );
}
