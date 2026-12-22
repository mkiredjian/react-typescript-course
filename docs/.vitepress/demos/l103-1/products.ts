import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { request } from "./http";

export type Product = { id: number; name: string; price: number };
export type NewProduct = Omit<Product, "id">;

export const productsQuery = (q: string) =>
  queryOptions({
    queryKey: ["products", "list", { q }],
    queryFn: ({ signal }) =>
      request<Product[]>(`/api/products?${new URLSearchParams({ q })}`, { signal }),
  });

export const productQuery = (id: number) =>
  queryOptions({
    queryKey: ["products", "detail", id],
    queryFn: ({ signal }) => request<Product>(`/api/products/${id}`, { signal }),
  });

export function useCreateProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (product: NewProduct) =>
      request<Product>("/api/products", { method: "POST", body: product }),
    onSuccess: (product) => {
      queryClient.setQueryData(productQuery(product.id).queryKey, product);
      return queryClient.invalidateQueries({ queryKey: ["products", "list"] });
    },
  });
}

export function useDeleteProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => request<void>(`/api/products/${id}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["products", "list"] }),
  });
}
