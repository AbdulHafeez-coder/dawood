import { createFileRoute } from "@tanstack/react-router";
import { StoreCatalog } from "@/components/StoreCatalog";
import { validateCatalogSearch } from "@/lib/catalog-search";

export const Route = createFileRoute("/shop")({
  validateSearch: validateCatalogSearch,
  head: () => ({ meta: [{ title: "Shop all products — Dawood Mart" }] }),
  component: StoreCatalog,
});
