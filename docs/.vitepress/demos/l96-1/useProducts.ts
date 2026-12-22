import { useQuery } from "@tanstack/react-query";
import { request } from "./http";

export type Product = { id: number; name: string; price: number };

export function useProducts() {
  return useQuery({
    queryKey: ["products"],
    queryFn: ({ signal }) => request<Product[]>("/api/products", { signal }),
  });
}
