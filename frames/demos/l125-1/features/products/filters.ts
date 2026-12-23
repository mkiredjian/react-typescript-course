import { useSearchParams } from "react-router";
import { categories } from "./types";
import type { Category } from "./types";

export const sortNames = {
  recommended: "Recommended",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
  rating: "Best rating",
} as const;

export type Sort = keyof typeof sortNames;
export const sorts = Object.keys(sortNames) as Sort[];

export type Filters = {
  q: string;
  category: Category | null;
  inStock: boolean;
  sort: Sort;
  page: number;
};

export function parseFilters(params: URLSearchParams): Filters {
  const page = Number(params.get("page"));
  return {
    q: params.get("q") ?? "",
    category: categories.find((item) => item === params.get("category")) ?? null,
    inStock: params.get("inStock") === "true",
    sort: sorts.find((item) => item === params.get("sort")) ?? "recommended",
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

export function toSearchParams(filters: Filters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.q !== "") params.set("q", filters.q);
  if (filters.category) params.set("category", filters.category);
  if (filters.inStock) params.set("inStock", "true");
  if (filters.sort !== "recommended") params.set("sort", filters.sort);
  if (filters.page > 1) params.set("page", String(filters.page));
  return params;
}

export function useFilters() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = parseFilters(searchParams);

  function changeFilters(changes: Partial<Filters>, options?: { replace: boolean }) {
    setSearchParams(toSearchParams({ ...filters, page: 1, ...changes }), options);
  }

  return { filters, changeFilters };
}
