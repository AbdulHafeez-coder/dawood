import { createFileRoute, notFound } from "@tanstack/react-router";
import { taxonomyGroups } from "@/lib/category-taxonomy.js";
import { StoreCatalog } from "@/components/StoreCatalog";
import { validateCatalogSearch } from "@/lib/catalog-search";
export const Route = createFileRoute("/category/$category")({
  validateSearch: validateCatalogSearch,
  beforeLoad: ({ params }) => {
    if (
      params.category !== "gadgets" &&
      !taxonomyGroups.some((group) => group.name.toLowerCase() === params.category)
    )
      throw notFound();
  },
  head: ({ params }) => ({ meta: [{ title: categoryName(params.category) + " — Dawood Mart" }] }),
  component: CategoryPage,
});
function categoryName(category: string) {
  return category === "gadgets"
    ? "Household"
    : category.charAt(0).toUpperCase() + category.slice(1);
}

function CategoryPage() {
  const { category } = Route.useParams();
  return <StoreCatalog fixedCategory={categoryName(category)} />;
}
