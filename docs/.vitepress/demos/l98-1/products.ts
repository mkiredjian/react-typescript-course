import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { request } from "./http";

export type Product = { id: number; name: string; price: number; liked: boolean };
export type NewProduct = Pick<Product, "name" | "price">;

export const productsQuery = queryOptions({
  queryKey: ["products"],
  queryFn: ({ signal }) => request<Product[]>("/api/products", { signal }),
});

export function useCreateProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (product: NewProduct) =>
      request<Product>("/api/products", { method: "POST", body: product }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["products"] }),
  });
}

export function useDeleteProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => request<void>(`/api/products/${id}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["products"] }),
  });
}
