import { useEffect, useState } from 'react';
import { useLocation } from '@tanstack/react-router';
import { ShoppingBag } from 'lucide-react';
import { useCart } from '@/lib/shop';
import { formatPKR } from '@/lib/format';
import { LazyCartDrawer } from './LazyCartDrawer';

export function FloatingCart() {
  const { cartCount, subtotal } = useCart();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const visible = cartCount > 0 && !pathname.startsWith('/admin') && !pathname.startsWith('/product/') && pathname !== '/checkout';
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => { if (cartCount === 0) setOpen(false); }, [cartCount]);
  useEffect(() => {
    document.body.classList.toggle('dm-has-cart-bar', visible);
    return () => document.body.classList.remove('dm-has-cart-bar');
  }, [visible]);
  if (!visible) return null;
  return <>
    <section className="dm-floating-cart" aria-label="Cart summary">
      <ShoppingBag size={21} aria-hidden="true" />
      <div aria-live="polite" aria-atomic="true"><span>{cartCount} {cartCount === 1 ? 'item' : 'items'}</span><strong>{formatPKR(subtotal)}</strong></div>
      <button type="button" className="dm-button" onClick={()=>setOpen(true)}>View Cart <span aria-hidden="true">→</span></button>
    </section>
    <LazyCartDrawer open={open} onClose={()=>setOpen(false)} />
  </>;
}
