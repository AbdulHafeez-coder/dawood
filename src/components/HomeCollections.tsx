import { Link } from "@tanstack/react-router";
import { CategoryArtwork, collectionPreview, useCollection } from "@/components/CategoryLanding";
import { ProductCard } from "@/components/ProductCard";
import { taxonomyGroups } from "@/lib/category-taxonomy.js";
import type { Product } from "@/lib/shop";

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
      <div className="dm-section dm-home-collections-intro">
        <h1>Shop by category</h1>
        <nav aria-label="Jump to a collection">
          {taxonomyGroups.map(({ name }) => (
            <a key={name} href={`#browse-${name.toLowerCase()}`}>
              {name}
            </a>
          ))}
        </nav>
      </div>
      {error ? (
        <div role="alert" className="dm-section dm-empty">
          {error}
          <button className="dm-button" onClick={refetch}>
            Retry
          </button>
        </div>
      ) : (
        taxonomyGroups.map(({ name }, index) => {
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
                  <Link
                    to="/category/$category"
                    params={{ category: key }}
                    aria-label={`View all ${name}`}
                  >
                    View all
                  </Link>
                </div>
                <CategoryArtwork name={name} eager={index === 0} />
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
