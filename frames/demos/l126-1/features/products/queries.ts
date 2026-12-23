import { queryOptions } from "@tanstack/react-query";
import { ApiError, request } from "../../lib/http";
import { toSearchParams } from "./filters";
import type { Filters } from "./filters";
import type { Product, ProductPage } from "./types";

const retry = (count: number, error: Error) =>
  !(error instanceof ApiError && error.status < 500) && count < 2;

export function productsQuery(filters: Filters) {
  const params = toSearchParams(filters).toString();
  return queryOptions({
    queryKey: ["products", "list", params],
    queryFn: ({ signal }) => request<ProductPage>(`/api/products?${params}`, { signal }),
    staleTime: 60_000,
    retry,
  });
}

export function productQuery(slug: string) {
  return queryOptions({
    queryKey: ["products", "detail", slug],
    queryFn: ({ signal }) => request<Product>(`/api/products/${slug}`, { signal }),
    staleTime: 60_000,
    retry,
  });
}

export function productsByIdsQuery(ids: number[]) {
  return queryOptions({
    queryKey: ["products", "by-ids", ids],
    queryFn: ({ signal }) =>
      ids.length === 0
        ? []
        : request<Product[]>(`/api/products/by-ids?ids=${ids.join(",")}`, { signal }),
    retry,
  });
}
