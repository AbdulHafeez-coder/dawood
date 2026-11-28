import { ArrowRight } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { collectionPreview, useCollection } from "@/components/CategoryLanding";
import { ProductCard } from "@/components/ProductCard";
import { taxonomyGroups } from "@/lib/category-taxonomy.js";
import type { Product } from "@/lib/shop";

const bannerCopy: Record<string, string> = {
  Sheets: "Wallpaper & table coverings",
  Towels: "Soft towels for bath and home",
  Crockery: "Dinnerware, cups & serving pieces",
  Household: "Storage, organizers & everyday essentials",
  Electronics: "Electric kettles, choppers & mixers",
};

export function HomeCollections({
  isFav,
  toggleFav,
}: {
  isFav: (id: string) => boolean;
  toggleFav: (product: Product) => void;
}) {
  const { products, loading, error, refetch } = useCollection(undefined, true);

  return (
    <>
      <section className="dm-store-hero dm-home-hero" aria-labelledby="home-hero-title">
        <div className="dm-store-hero-copy">
          <h1 id="home-hero-title">Make yourself at home.</h1>
          <p>From wallpaper and soft towels to tableware and everyday kitchen essentials.</p>
          <Link className="dm-button" to="/shop">Shop all products <ArrowRight size={17} aria-hidden="true" /></Link>
        </div>
        <picture className="dm-home-hero-photo">
          <img
            src="/images/storefront/banners/home-hero-1200.webp"
            srcSet="/images/storefront/banners/home-hero-640.webp 640w, /images/storefront/banners/home-hero-1200.webp 1200w"
            sizes="(max-width: 767px) 92vw, (max-width: 1600px) 51vw, 815px"
            width={1200}
            height={800}
            alt=""
            fetchPriority="high"
          />
        </picture>
      </section>
      <section id="collections" className="dm-section dm-home-categories" aria-labelledby="home-categories-title">
        <h2 id="home-categories-title">Shop by category</h2>
        <nav aria-label="Shop by category">
          {taxonomyGroups.map(({ name }) => {
            const key = name.toLowerCase();
            return (
              <Link key={name} to="/category/$category" params={{ category: key }} className="dm-category-tile">
                <img className="dm-category-tile-media" src={`/images/storefront/banners/promo-${key}.webp`}
                  alt="" width={1260} height={840} loading="lazy" decoding="async" />
                <span className="dm-category-tile-label">{name}</span>
              </Link>
            );
          })}
        </nav>
      </section>
      {error ? (
        <div role="alert" className="dm-section dm-empty">
          {error}
          <button className="dm-button" onClick={refetch}>
            Retry
          </button>
        </div>
      ) : (
        taxonomyGroups.map(({ name }) => {
          const key = name.toLowerCase();
          const featured = collectionPreview(products, name);
          return (
            <section
              key={name}
              id={`browse-${key}`}
              className="dm-section dm-home-collection"
              aria-labelledby={`heading-${key}`}
            >
              <div className="dm-home-collection-heading">
                <div>
                  <h2 id={`heading-${key}`}>{name}</h2>
                  <p>{bannerCopy[name]}</p>
                </div>
                <Link className="dm-text-link" to="/category/$category" params={{ category: key }}>
                  Shop {name} <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </div>
              {loading ? (
                <div
                  className="dm-home-collection-grid"
                  aria-label={`Loading ${name}`}
                  aria-busy="true"
                >
                  {Array.from({ length: 5 }, (_, i) => (
                    <div className="dm-skeleton" key={i} />
                  ))}
                </div>
              ) : featured.length ? (
                <div className="dm-home-collection-grid">
                  {featured.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      isFavourite={isFav(product.id)}
                      onToggleFav={toggleFav}
                    />
                  ))}
                </div>
              ) : (
                <p className="dm-home-collection-empty">
                  No products available in this collection.
                </p>
              )}
            </section>
          );
        })
      )}
    </>
  );
}
