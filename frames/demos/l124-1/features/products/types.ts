export const categories = ["lamps", "desks", "chairs", "storage"] as const;
export type Category = (typeof categories)[number];

export const categoryNames: Record<Category, string> = {
  lamps: "Lamps",
  desks: "Desks",
  chairs: "Chairs",
  storage: "Storage",
};

export type Product = {
  id: number;
  slug: string;
  name: string;
  category: Category;
  priceInCents: number;
  rating: number;
  stock: number;
  icon: string;
  description: string;
};

export type ProductPage = {
  items: Product[];
  total: number;
  page: number;
  pageCount: number;
};
