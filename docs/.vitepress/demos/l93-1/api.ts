import { request } from "./http";

export type Product = { id: number; name: string; price: number };

function isProduct(value: unknown): value is Product {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "number" &&
    "name" in value &&
    typeof value.name === "string" &&
    "price" in value &&
    typeof value.price === "number"
  );
}

export async function fetchProducts(signal?: AbortSignal): Promise<Product[]> {
  const data = await request("/api/products", { signal });
  if (!Array.isArray(data) || !data.every(isProduct)) {
    throw new Error("The server sent products in an unknown format");
  }
  return data;
}

export async function fetchProduct(id: number, signal?: AbortSignal): Promise<Product> {
  const data = await request(`/api/products/${id}`, { signal });
  if (!isProduct(data)) throw new Error("The server sent a product in an unknown format");
  return data;
}
