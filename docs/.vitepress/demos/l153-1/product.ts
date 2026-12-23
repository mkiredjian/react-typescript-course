export type Product = {
  id: string;
  name: string;
  availability: "in-stock" | "soon" | "sold-out";
};

export type ProductFilter = { search: string; onlyInStock: boolean };

export function filterProducts(products: Product[], filter: ProductFilter): Product[] {
  const search = filter.search.trim().toLowerCase();
  return products.filter(
    ({ name, availability }) =>
      name.toLowerCase().includes(search) && (!filter.onlyInStock || availability === "in-stock"),
  );
}
