export type Product = { id: number; name: string; price: number };

let products: Product[] = [
  { id: 1, name: "Laptop", price: 900 },
  { id: 2, name: "Mouse", price: 20 },
];

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function fetchProducts(): Promise<Product[]> {
  await wait(600);
  return products;
}

export async function fetchProduct(id: number): Promise<Product | undefined> {
  await wait(600);
  return products.find((product) => product.id === id);
}

export async function saveProduct(name: string, price: number): Promise<Product> {
  await wait(600);
  const product = { id: products.length + 1, name, price };
  products = [...products, product];
  return product;
}
