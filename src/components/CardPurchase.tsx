import { useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";
import { useCart, type Product } from "@/lib/shop";
import { isPvcSheet, usePvcSizes } from "@/lib/pvc-sizes";
import { sheetDesigns, sheetInventory } from "@/lib/sheet-inventory.js";
import { assertPurchasable, canPurchase } from "@/lib/product-availability";
import { supabase } from "@/lib/supabase";
import { formatPKR } from "@/lib/format";

export function CardPurchase({ product: p }: { product: Product }) {
  const { addToCart, cart } = useCart();
  const [expanded, setExpanded] = useState(false);
  const [size, setSize] = useState("");
  const [designId, setDesignId] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const action = useRef<HTMLButtonElement>(null);
  const sizeField = useRef<HTMLSelectElement>(null);
  const returnFocus = useRef(false);
  const panelId = useId();
  const linked = isPvcSheet(p.id);
  const available = canPurchase(p);
  const decorative = sheetInventory(p.id) === "decorative_sheet_sizes";
  const sizes = usePvcSizes(expanded && linked, p.id);
  const variant = sizes.find((v) => v.size === size);
  const design = sheetDesigns.find((d) => d.id === designId);
  useEffect(() => {
    if (expanded) sizeField.current?.focus({ preventScroll: true });
    if (!expanded && returnFocus.current) {
      returnFocus.current = false;
      action.current?.focus({ preventScroll: true });
    }
  }, [expanded]);

  async function add() {
    if (lock.current || !available) return;
    if (linked && !expanded) {
      setExpanded(true);
      return;
    }
    if (linked && (!variant || (decorative && !design))) return;
    lock.current = true;
    setBusy(true);
    try {
      await assertPurchasable(supabase, [p.id]);
      if (linked && variant) {
        const { data, error } = await supabase
          .from(sheetInventory(p.id) || "pvc_sheet_sizes")
          .select("*")
          .eq("size", size)
          .single();
        const reserved = cart
          .filter(
            (i) =>
              sheetInventory(i.baseId || i.id) === sheetInventory(p.id) && i.variantSize === size,
          )
          .reduce((sum, i) => sum + i.qty, 0);
        if (error || !data || data.available <= reserved)
          throw new Error("This size is unavailable in the requested quantity.");
        const item = {
          ...p,
          id: `${p.id}::${size}${design ? `::${design.id}` : ""}`,
          price: data.price,
          ...(design ? { img: p.gallery[sheetDesigns.indexOf(design)] || design.image } : {}),
        };
        if (
          !addToCart(item, 1, {
            baseId: p.id,
            baseName: p.display_name || p.name,
            variantSize: size,
            variantSizeLabel: `${size} inches`,
            ...(design ? { variantColor: design.id, variantColorLabel: design.label } : {}),
          })
        )
          return;
      } else if (!addToCart(p)) return;
      toast.success("Product added to cart successfully.", { duration: 2500 });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to add product. Please retry.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <div className="dm-card-purchase">
      {expanded && (
        <div id={panelId} className="dm-quick-options">
          <label>
            Size
            <select
              ref={sizeField}
              aria-label="Size"
              value={size}
              onChange={(e) => setSize(e.target.value)}
            >
              <option value="">{sizes.length ? "Choose size" : "Loading sizes…"}</option>
              {sizes.map((v) => (
                <option key={v.size} value={v.size} disabled={v.available < 1}>
                  {v.size.replace("x", " × ")} inches — {formatPKR(v.price)}
                  {v.available < 1 ? " · Sold out" : ""}
                </option>
              ))}
            </select>
          </label>
          {decorative && (
            <label>
              Design
              <select
                aria-label="Design"
                value={designId}
                onChange={(e) => setDesignId(e.target.value)}
              >
                <option value="">Choose design</option>
                {sheetDesigns.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button
            type="button"
            className="dm-options-close"
            onClick={() => {
              returnFocus.current = true;
              setExpanded(false);
            }}
          >
            Cancel selection
          </button>
        </div>
      )}
      <button
        type="button"
        ref={action}
        className="dm-button dm-button-secondary dm-card-add"
        onClick={add}
        aria-expanded={linked ? expanded : undefined}
        aria-controls={linked && expanded ? panelId : undefined}
        disabled={!available || busy || (expanded && (!variant || (decorative && !design)))}
      >
        {busy
          ? "Adding…"
          : !available
            ? "Out of stock"
            : linked && !expanded
              ? "Choose options"
              : "Add to cart"}
      </button>
    </div>
  );
}
