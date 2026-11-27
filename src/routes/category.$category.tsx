import { createFileRoute, notFound } from "@tanstack/react-router";
import { taxonomyGroups } from "@/lib/category-taxonomy.js";
import { Index, Route as HomeRoute } from "./index";
export const Route = createFileRoute("/category/$category")({
  validateSearch: HomeRoute.options.validateSearch,
  beforeLoad: ({ params }) => {
    if (
      params.category !== "gadgets" &&
      !taxonomyGroups.some((group) => group.name.toLowerCase() === params.category)
    )
      throw notFound();
  },
  component: CategoryPage,
});
function CategoryPage() {
  const { category } = Route.useParams();
  const name = category === "gadgets" ? "Household" : category[0].toUpperCase() + category.slice(1);
  return <Index fixedCategory={name} />;
}
