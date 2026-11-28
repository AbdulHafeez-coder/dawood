function priceFilter(value: unknown) {
  const input =
    typeof value === "number" ? String(value) : typeof value === "string" ? value.trim() : "";
  return input && Number.isFinite(Number(input)) && Number(input) >= 0 ? input : undefined;
}

export const validateCatalogSearch = (
  s: Record<string, unknown>,
): {
  sub?: string;
  q?: string;
  category?: string;
  page?: number;
  sort?: string;
  stock?: string;
  min?: string;
  max?: string;
} => ({
  sub: typeof s.sub === "string" ? s.sub : undefined,
  q: typeof s.q === "string" ? s.q : undefined,
  category: typeof s.category === "string" ? s.category : undefined,
  page: s.page == null ? undefined : Math.max(1, Math.floor(Number(s.page) || 1)),
  sort: typeof s.sort === "string" ? s.sort : undefined,
  stock: typeof s.stock === "string" ? s.stock : undefined,
  min: priceFilter(s.min),
  max: priceFilter(s.max),
});

export type CatalogSearch = ReturnType<typeof validateCatalogSearch>;
