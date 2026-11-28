import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { BrowseLayout } from "@/components/BrowseLayout";
import { HomeCollections } from "@/components/HomeCollections";
import { useFavourites } from "@/lib/shop";
import { validateCatalogSearch } from "@/lib/catalog-search";

export const Route = createFileRoute("/")({
  validateSearch: validateCatalogSearch,
  beforeLoad: ({ search, location }) => {
    if (location.hash === "shop" || Object.values(search).some(Boolean)) {
      throw redirect({ to: "/shop", search, replace: true });
    }
  },
  head: () => ({
    meta: [
      { title: "Dawood Mart — Home, kitchen & everyday essentials" },
      {
        name: "description",
        content:
          "Explore crockery, kitchenware, table sheets, towels and home essentials at Dawood Mart. Shop the collection in Pakistan.",
      },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const { isFav, toggleFav } = useFavourites();
  const navigate = useNavigate();

  useEffect(() => {
    // URL fragments are not sent with the server request.
    if (window.location.hash === "#shop") void navigate({ to: "/shop", replace: true });
  }, [navigate]);

  return (
    <BrowseLayout>
      <main>
        <HomeCollections isFav={isFav} toggleFav={toggleFav} />
      </main>
    </BrowseLayout>
  );
}
