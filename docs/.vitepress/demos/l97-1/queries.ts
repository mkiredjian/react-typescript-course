import { queryOptions } from "@tanstack/react-query";
import { request } from "./http";

export type Product = { id: number; name: string; price: number };

export function productQuery(id: number, staleTime: number) {
  return queryOptions({
    queryKey: ["products", id],
    queryFn: ({ signal }) => request<Product>(`/api/products/${id}`, { signal }),
    staleTime,
  });
}

export function searchQuery(text: string) {
  return queryOptions({
    queryKey: ["products", { q: text }],
    queryFn: ({ signal }) =>
      request<Product[]>(`/api/products?${new URLSearchParams({ q: text })}`, { signal }),
  });
}
