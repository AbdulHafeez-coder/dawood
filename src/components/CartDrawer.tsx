import { assertPurchasable } from "@/lib/product-availability";
import { supabase } from "@/lib/supabase";
import { useState } from "react";
import {
  ShoppingBag,
  X,
  Plus,
  Minus,
  Trash2,
  ArrowRight,
  Truck,
  Tag,
  ChevronDown,
} from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { useCart, useCoupon, FREE_SHIPPING_THRESHOLD } from "@/lib/shop";
import { formatPKR } from "@/lib/format";
import { deliveryOptions, deliverySummary, useDeliveryMethod } from "@/lib/fulfillment";
import { SafeImage } from "@/components/ui/SafeImage";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";

export function CartDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const { cart, changeQty, removeItem, restoreItem, cartCount, subtotal } = useCart();
  const { couponCode, activeCoupon, applyCoupon, removeCoupon, calculateDiscount } = useCoupon();
  const [checking, setChecking] = useState(false);
  const [couponInput, setCouponInput] = useState("");

  const discount = calculateDiscount(subtotal);
  const discountedSubtotal = Math.max(0, subtotal - discount);
  const method = useDeliveryMethod();
  const fulfillment = deliverySummary(method, discountedSubtotal);
  const finalTotal = discountedSubtotal + fulfillment.shipping;

  const freeShippingProgress = Math.min(
    100,
    Math.round((discountedSubtotal / FREE_SHIPPING_THRESHOLD) * 100),
  );
  const amountToFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - discountedSubtotal);

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    const res = applyCoupon(couponInput, subtotal);
    if (res.ok) {
      toast.success(res.message);
      setCouponInput("");
    } else {
      toast.error(res.message);
    }
  };

  const handleRemoveCoupon = () => {
    removeCoupon();
    toast.info("Coupon removed.");
  };

  const handleQty = (item: (typeof cart)[number], delta: number) => {
    const nextQty = item.qty + delta;
    const prevSnapshot = { ...item };
    changeQty(item.id, delta);
    const newSubtotal = cart.reduce(
      (s, i) => s + (i.id === item.id ? Math.max(0, nextQty) * i.price : i.qty * i.price),
      0,
    );
    const newCount = cart.reduce(
      (n, i) => n + (i.id === item.id ? Math.max(0, nextQty) : i.qty),
      0,
    );
    const prevQty = item.qty;
    const newQty = Math.max(0, nextQty);
    const prevLine = item.price * prevQty;
    const newLine = item.price * newQty;
    if (nextQty <= 0) {
      toast.success(`Removed ${item.name} from cart`, {
        description: (
          <div className="text-xs leading-relaxed">
            <div>
              Qty <b>{prevQty}</b> → <b>0</b> · Line <b>{formatPKR(prevLine)}</b> →{" "}
              <b>{formatPKR(0)}</b>
            </div>
            <div className="opacity-70">
              Cart total {formatPKR(newSubtotal)} · {newCount} item{newCount === 1 ? "" : "s"}
            </div>
          </div>
        ),
        action: {
          label: "Undo",
          onClick: () => restoreItem(prevSnapshot),
        },
      });
    } else {
      toast.success(`${item.name} — qty ${nextQty}`, {
        description: (
          <div className="text-xs leading-relaxed">
            <div>
              Qty <b>{prevQty}</b> → <b>{newQty}</b> · Line <b>{formatPKR(prevLine)}</b> →{" "}
              <b>{formatPKR(newLine)}</b>
            </div>
            <div className="opacity-70">Cart total {formatPKR(newSubtotal)}</div>
          </div>
        ),
        action: {
          label: "Undo",
          onClick: () => changeQty(item.id, -delta),
        },
      });
    }
  };

  const handleRemove = (item: (typeof cart)[number]) => {
    const snapshot = { ...item };
    const newSubtotal = cart.reduce((s, i) => s + (i.id === item.id ? 0 : i.qty * i.price), 0);
    const newCount = cart.reduce((n, i) => n + (i.id === item.id ? 0 : i.qty), 0);
    removeItem(item.id);
    toast.success(`Removed ${item.name} from cart`, {
      description: `Cart total: ${formatPKR(newSubtotal)} · ${newCount} item${newCount === 1 ? "" : "s"}`,
      action: {
        label: "Undo",
        onClick: () => restoreItem(snapshot),
      },
    });
  };

  return (
    <Sheet open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <SheetContent
        side="right"
        className="dm-cart flex flex-col gap-0 border-l-0 p-0"
        hideCloseButton
      >
        <SheetHeader className="sr-only">
          <SheetTitle>Your basket</SheetTitle>
          <SheetDescription>View and manage items in your cart.</SheetDescription>
        </SheetHeader>

        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-brand-line px-4 py-1 sm:px-5">
          <div className="flex items-center gap-2 font-display text-xl font-semibold tracking-tight">
            <ShoppingBag size={20} strokeWidth={1.75} /> Your basket
            <span className="text-sm font-medium text-brand-ink-soft">({cartCount})</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="grid size-11 place-items-center text-brand-ink-soft hover:bg-brand-sand"
          >
            <X size={22} />
          </button>
        </div>

        {/* Free Shipping Progress Bar */}
        {cart.length > 0 && method === "home" && (
          <div className="shrink-0 border-b border-brand-line bg-brand-sand px-4 py-2 text-brand-primary sm:px-5">
            <div className="mb-1.5 flex items-center justify-between gap-2 text-sm font-medium">
              <span className="flex items-center gap-2">
                <Truck size={16} className="shrink-0" />
                {discountedSubtotal >= FREE_SHIPPING_THRESHOLD ? (
                  <strong>Free delivery unlocked</strong>
                ) : (
                  <span>
                    <strong>{formatPKR(amountToFreeShipping)}</strong> more for free delivery
                  </span>
                )}
              </span>
              <span className="shrink-0 tabular-nums">{freeShippingProgress}%</span>
            </div>
            <div className="h-1 overflow-hidden bg-brand-stone">
              <div
                className="h-full bg-brand-primary transition-all duration-500 motion-reduce:transition-none"
                style={{ width: `${freeShippingProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* Cart Items List */}
        <div className="dm-cart-items flex-1 overflow-y-auto px-4 sm:px-5">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center text-black/50 gap-3">
              <ShoppingBag size={36} strokeWidth={1.25} />
              <p>Your basket is empty.</p>
              <button
                onClick={onClose}
                className="text-black underline text-sm hover:text-black/80 transition-colors"
              >
                Keep shopping
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-brand-line">
              {cart.map((i) => (
                <li key={i.id} className="flex gap-2.5 py-1.5 sm:gap-3">
                  <div
                    className={`${i.bg} size-14 shrink-0 overflow-hidden bg-brand-sand sm:size-16`}
                  >
                    <SafeImage
                      src={i.img}
                      alt={i.name}
                      width={1024}
                      height={1024}
                      loading="lazy"
                      decoding="async"
                      className="size-full object-contain"
                    />
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="line-clamp-2 text-base leading-5 font-medium">
                          {i.baseName ?? i.name}
                        </div>
                        {(i.variantSizeLabel || i.variantColorLabel) && (
                          <div className="mt-1 flex flex-wrap items-center gap-1">
                            {i.variantSizeLabel && (
                              <span className="dm-cart-badge">
                                {i.variantSizeLabel}
                                {i.variantSizeNote ? ` · ${i.variantSizeNote}` : ""}
                              </span>
                            )}
                            {i.variantColorLabel && (
                              <span className="dm-cart-badge">
                                <span
                                  aria-hidden
                                  className="inline-block h-2.5 w-2.5 rounded-full border border-black/10"
                                  style={{ background: i.variantColorSwatch ?? "#000" }}
                                />
                                {i.variantColorLabel}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                      <div className="flex shrink-0 flex-col items-end whitespace-nowrap tabular-nums">
                        <span className="text-base leading-5 font-semibold">
                          {formatPKR(i.price * i.qty)}
                        </span>
                        {i.original_price && i.original_price > i.price && (
                          <div className="flex flex-wrap items-center justify-end gap-x-1.5">
                            <del className="text-sm leading-5 text-brand-ink-soft">
                              {formatPKR(i.original_price * i.qty)}
                            </del>
                            <span className="dm-cart-badge font-semibold">
                              {Math.round((1 - i.price / i.original_price) * 100)}% OFF
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="mt-auto flex items-center justify-between gap-2">
                      <div className="inline-flex items-center border border-brand-line">
                        <button
                          onClick={() => handleQty(i, -1)}
                          className="grid h-9 w-10 place-items-center text-brand-ink-soft hover:bg-brand-sand"
                          aria-label="Decrease"
                        >
                          <Minus size={14} />
                        </button>
                        <span className="min-w-6 text-center text-base tabular-nums">{i.qty}</span>
                        <button
                          onClick={() => handleQty(i, 1)}
                          className="grid h-9 w-10 place-items-center text-brand-ink-soft hover:bg-brand-sand"
                          aria-label="Increase"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                      <button
                        onClick={() => handleRemove(i)}
                        className="inline-flex min-h-9 items-center gap-1 text-sm text-brand-ink-soft hover:text-brand-primary hover:underline"
                        aria-label={`Remove ${i.name}`}
                      >
                        <Trash2 size={14} /> Remove
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Promo Code & Footer Checkout */}
        {cart.length > 0 && (
          <div className="dm-cart-footer shrink-0 border-t border-brand-line bg-brand-paper px-4 pt-1 pb-3 sm:px-5">
            <div className="relative">
              <details className="dm-cart-promo">
                <summary className="flex min-h-10 w-fit cursor-pointer list-none items-center gap-1.5 text-sm font-medium text-brand-primary hover:underline">
                  <Tag size={15} aria-hidden="true" /> Promo code
                  <ChevronDown size={15} aria-hidden="true" />
                </summary>
                {activeCoupon ? (
                  <div className="mb-2 flex items-center justify-between gap-2 border border-brand-line bg-brand-sand px-3 text-sm text-brand-primary">
                    <div className="min-w-0 py-2">
                      <strong>{activeCoupon.code}</strong> · {activeCoupon.description}
                    </div>
                    <button
                      type="button"
                      onClick={handleRemoveCoupon}
                      className="grid size-10 shrink-0 place-items-center hover:bg-brand-stone"
                      aria-label="Remove coupon"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyCoupon} className="mb-2 flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="Promo code"
                      aria-label="Promo code"
                      className="min-h-11 min-w-0 flex-1 border border-brand-line bg-brand-canvas px-3 text-base uppercase placeholder:normal-case placeholder:text-brand-ink-soft"
                    />
                    <button
                      type="submit"
                      className="border border-brand-primary px-4 text-sm font-semibold text-brand-primary hover:bg-brand-sand"
                    >
                      Apply
                    </button>
                  </form>
                )}
              </details>
              <button
                type="button"
                className="absolute top-0 right-0 min-h-10 text-sm font-medium text-brand-primary hover:underline"
                onClick={onClose}
              >
                Continue Shopping
              </button>
            </div>

            {/* Price Calculations */}
            <div className="grid gap-0.5 tabular-nums">
              <div className="flex justify-between gap-2 text-sm text-brand-ink-soft">
                <span>Subtotal</span>
                <span>{formatPKR(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between gap-2 text-sm font-medium text-brand-primary">
                  <span className="flex items-center gap-1">
                    <Tag size={13} /> Discount ({activeCoupon?.code})
                  </span>
                  <span>-{formatPKR(discount)}</span>
                </div>
              )}
              <div className="flex justify-between gap-2 text-sm text-brand-ink-soft">
                <span>{method === "home" ? "Shipping" : deliveryOptions[method].label}</span>
                <span className="text-right">{fulfillment.shippingLabel}</span>
              </div>
              <div className="mt-1 flex justify-between gap-2 border-t border-brand-line pt-1 text-lg font-bold">
                <span>{fulfillment.totalLabel}</span>
                <span>{formatPKR(finalTotal)}</span>
              </div>
            </div>

            <button
              type="button"
              disabled={checking}
              onClick={async () => {
                setChecking(true);
                try {
                  await assertPurchasable(
                    supabase,
                    cart.map((p) => p.baseId || p.id),
                  );
                  onClose();
                  void navigate({ to: "/checkout" });
                } catch (error) {
                  toast.error(
                    error instanceof Error ? error.message : "Unable to check availability.",
                  );
                } finally {
                  setChecking(false);
                }
              }}
              className="mt-2 flex min-h-11 w-full items-center justify-center gap-2 bg-brand-primary text-base font-semibold text-white hover:bg-brand-primary-hover disabled:cursor-wait disabled:opacity-70"
            >
              Checkout <ArrowRight size={18} />
            </button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
