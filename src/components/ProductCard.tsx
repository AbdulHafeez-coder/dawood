import { memo, useState, type CSSProperties } from "react";
import { Link } from "@tanstack/react-router";
import { Heart, X } from "lucide-react";
import type { Product } from "@/lib/shop";
import { formatPKR } from "@/lib/format";
import { StoreImage } from "./StoreImage";
import { CardPurchase } from "./CardPurchase";

const cleaningTowelCollage = "https://static-01.daraz.pk/p/510b12a52f94fad147da070fdbd3f329.jpg";
const cleaningTowelPackPhoto = "https://static-01.daraz.pk/p/054250f109a07f440b92c64e5594af7b.jpg";

// Crops apply to individual source photos. The product gallery uses the original framing.
const cardCrops = new Map<string, CSSProperties>([
  [cleaningTowelPackPhoto, { scale: "1.66", transformOrigin: "left 60%" }],
  ["https://static-01.daraz.pk/p/29ae7a4dcb06fb833ac2bae2f3357f37.png", { scale: "1.1" }],
  ["https://static-01.daraz.pk/p/c1c2b1cccb0f9b9c58bfe7375fce8b9a.png", { scale: "1.17" }],
  [
    "https://cdn.shopify.com/s/files/1/0693/1169/2999/files/WhatsAppImage2025-12-27at1.02.27PM.jpg",
    { objectPosition: "50% 34%" },
  ],
  [
    "https://cdn.shopify.com/s/files/1/0693/1169/2999/files/WhatsAppImage2026-10-23at5.23.47PM.jpg",
    { objectPosition: "50% 34%" },
  ],
]);

type Props = {
  product: Product;
  isFavourite: boolean;
  onToggleFav: (p: Product) => void;
  favAction?: "heart" | "remove";
};
export const ProductCard = memo(function ProductCard({
  product: p,
  isFavourite,
  onToggleFav,
  favAction = "heart",
}: Props) {
  const original = p.img || p.gallery?.find(Boolean);
  const primary =
    original === cleaningTowelCollage && p.gallery?.includes(cleaningTowelPackPhoto)
      ? cleaningTowelPackPhoto
      : original;
  const second = p.gallery?.find((src) => src && src !== primary && src !== original);
  const crop = primary ? cardCrops.get(primary.split("?")[0]) : undefined;
  const [hovered, setHovered] = useState(false),
    [loaded, setLoaded] = useState(false),
    [failed, setFailed] = useState(false);
  const name = p.display_name || p.name;
  return (
    <article className="dm-product">
      <div className="dm-product-photo">
        <Link
          to="/product/$id"
          params={{ id: p.slug || p.id }}
          aria-label={name}
          onPointerEnter={(event) => {
            if (event.pointerType === "mouse") setHovered(true);
          }}
        >
          <StoreImage src={primary} alt={name} loading="lazy" className="dm-primary" style={crop} />
          {hovered && second && !failed && (
            <StoreImage
              key={second}
              src={second}
              alt=""
              className={`dm-secondary ${loaded ? "is-loaded" : ""}`}
              onLoad={() => setLoaded(true)}
              onError={() => setFailed(true)}
            />
          )}
        </Link>
        <button
          type="button"
          className="dm-icon dm-save"
          onClick={() => onToggleFav(p)}
          aria-label={
            favAction === "remove" || isFavourite ? "Remove from favourites" : "Save to favourites"
          }
          aria-pressed={isFavourite}
        >
          {favAction === "remove" ? (
            <X size={19} />
          ) : (
            <Heart size={19} fill={isFavourite ? "currentColor" : "none"} />
          )}
        </button>
      </div>
      <div className="dm-product-info">
        <Link
          to="/product/$id"
          params={{ id: p.slug || p.id }}
          className="dm-product-name"
          title={name}
        >
          {name}
        </Link>
        <div className="dm-price">
          <strong>{formatPKR(p.price)}</strong>
          {p.original_price && p.original_price > p.price ? (
            <del>{formatPKR(p.original_price)}</del>
          ) : null}
        </div>
        <CardPurchase product={p} />
      </div>
    </article>
  );
});
