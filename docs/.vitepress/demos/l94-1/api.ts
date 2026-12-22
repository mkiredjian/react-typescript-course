import { request } from "./http";

export type Product = { id: number; name: string; price: number };
export type NewProduct = Omit<Product, "id">;

export const fetchProducts = (signal?: AbortSignal) =>
  request<Product[]>("/api/products", { signal });

export const createProduct = (product: NewProduct) =>
  request<Product>("/api/products", { method: "POST", body: product });

export const updateProduct = (id: number, changes: Partial<NewProduct>) =>
  request<Product>(`/api/products/${id}`, { method: "PATCH", body: changes });

export const deleteProduct = (id: number) =>
  request<void>(`/api/products/${id}`, { method: "DELETE" });
