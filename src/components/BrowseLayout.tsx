import { useState, type ReactNode } from "react";
import { LazyCartDrawer } from "./LazyCartDrawer";
import { MobileBottomNav } from "./MobileBottomNav";
import { SiteFooter } from "./SiteFooter";
import { StoreHeader } from "./StoreHeader";

export function BrowseLayout({ children }: { children: ReactNode }) {
  const [cartOpen, setCartOpen] = useState(false);
  const openCart = () => setCartOpen(true);

  return (
    <div className="storefront dm-home pb-20 lg:pb-0">
      <StoreHeader onOpenCart={openCart} />
      {children}
      <SiteFooter />
      <MobileBottomNav onOpenCart={openCart} />
      <LazyCartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </div>
  );
}
