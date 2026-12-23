import type { Category, Product } from "../features/products/types";

type Row = [string, Category, number, number, number, string, string];

const rows: Row[] = [
  ["Oak desk lamp", "lamps", 4990, 4.6, 12, "💡", "Warm light and a foot made of oak."],
  ["Floor lamp Arc", "lamps", 12900, 4.2, 4, "🛋️", "A large arc over your sofa."],
  ["Reading light", "lamps", 2490, 4.8, 30, "📖", "Clip it to your book or your bed."],
  ["Paper lantern", "lamps", 1990, 3.9, 0, "🏮", "Light as a feather, soft as the moon."],
  ["Standing desk", "desks", 44900, 4.7, 5, "🧍", "Sit or stand, with one button."],
  ["Small writing desk", "desks", 15900, 4.1, 8, "✍️", "Fits into every corner."],
  ["Oak table", "desks", 62900, 4.9, 2, "🪵", "Space for six people and one cake."],
  ["Office chair Pro", "chairs", 28900, 4.5, 9, "🪑", "Supports your back for eight hours."],
  ["Wooden stool", "chairs", 3990, 4.3, 25, "🌳", "Simple, stable and easy to stack."],
  ["Lounge chair", "chairs", 34900, 4.8, 3, "😌", "You will not want to stand up again."],
  ["Wall shelf", "storage", 5990, 4.4, 14, "📚", "Three boards for your favorite books."],
  ["Box set", "storage", 2990, 4.0, 40, "📦", "Four boxes that end the chaos."],
  ["Coat rack", "storage", 7990, 3.8, 6, "🧥", "Eight hooks, and it never falls over."],
  ["Drawer unit", "storage", 18900, 4.6, 0, "🗄️", "Five drawers on quiet wheels."],
];

const products: Product[] = rows.map(
  ([name, category, priceInCents, rating, stock, icon, description], index) => ({
    id: index + 1,
    slug: name.toLowerCase().replaceAll(" ", "-"),
    name,
    category,
    priceInCents,
    rating,
    stock,
    icon,
    description,
  }),
);

const PAGE_SIZE = 6;

const sorters: Record<string, (a: Product, b: Product) => number> = {
  "price-asc": (a, b) => a.priceInCents - b.priceInCents,
  "price-desc": (a, b) => b.priceInCents - a.priceInCents,
  rating: (a, b) => b.rating - a.rating,
};

const json = (body: unknown, status = 200) => Response.json(body, { status });

function findProducts(params: URLSearchParams) {
  const q = params.get("q")?.toLowerCase() ?? "";
  const category = params.get("category");
  const found = products
    .filter((product) => product.name.toLowerCase().includes(q))
    .filter((product) => !category || product.category === category)
    .filter((product) => params.get("inStock") !== "true" || product.stock > 0)
    .toSorted(sorters[params.get("sort") ?? ""] ?? (() => 0));

  const pageCount = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
  const page = Math.min(Number(params.get("page") ?? 1), pageCount);
  const start = (page - 1) * PAGE_SIZE;
  return { items: found.slice(start, start + PAGE_SIZE), total: found.length, page, pageCount };
}

type OrderInput = {
  customer: Record<string, string>;
  items: { productId: number; quantity: number }[];
};

const finishedOrders = new Map<string, { id: string; total: number }>();

function createOrder(key: string, { customer, items }: OrderInput) {
  const existing = finishedOrders.get(key);
  if (existing) return json(existing, 201);

  if (customer.email.endsWith("@example.org")) {
    return json(
      { message: "Please check your input", errors: { email: "We can't deliver to this address" } },
      422,
    );
  }

  let total = 0;
  for (const { productId, quantity } of items) {
    const product = products.find((item) => item.id === productId);
    if (!product || product.stock < quantity) {
      return json({ message: `Sorry, "${product?.name}" is not available any more` }, 409);
    }
    total += product.priceInCents * quantity;
  }
  for (const { productId, quantity } of items) {
    const product = products.find((item) => item.id === productId);
    if (product) product.stock -= quantity;
  }

  const order = { id: `A-${1001 + finishedOrders.size}`, total };
  finishedOrders.set(key, order);
  return json(order, 201);
}

async function answer(request: Request): Promise<Response> {
  const { pathname, searchParams } = new URL(request.url);

  if (request.method === "POST" && pathname === "/api/orders") {
    return createOrder(request.headers.get("Idempotency-Key") ?? "", await request.json());
  }
  if (pathname === "/api/products") return json(findProducts(searchParams));
  if (pathname === "/api/products/by-ids") {
    const ids = searchParams.get("ids")?.split(",").map(Number) ?? [];
    return json(products.filter((product) => ids.includes(product.id)));
  }
  const slug = pathname.replace("/api/products/", "");
  const product = products.find((item) => item.slug === slug);
  return product ? json(product) : json({ message: "This product doesn't exist" }, 404);
}

/** Works like the real `fetch`, but the answers come from this file. */
export async function fetch(url: string, init?: RequestInit): Promise<Response> {
  const request = new Request(new URL(url, window.location.origin), init);
  const delay = import.meta.env.MODE === "test" ? 0 : 500;
  await new Promise((resolve) => setTimeout(resolve, delay));
  request.signal.throwIfAborted();
  return answer(request);
}
