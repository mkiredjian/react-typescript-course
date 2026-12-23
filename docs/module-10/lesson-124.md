# Lesson 124: Project 3, the catalog

Module 10, final project, part 2 of 4. You build the product list with search, filters, sorting and pages.

<DemoFrame name="l124-1/CatalogDemo" sizes />

The gray line shows the address. Watch it while you filter.

## Step 1: filters and the address

The filters live in the address. The components should not have to know about text like `"price-asc"` or `null`. So we translate in both directions, in **one** file:

```ts
// src/features/products/filters.ts
import { useSearchParams } from "react-router";
import { categories } from "./types";
import type { Category } from "./types";

export const sortNames = {
  recommended: "Recommended",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
  rating: "Best rating",
} as const;

export type Sort = keyof typeof sortNames;
export const sorts = Object.keys(sortNames) as Sort[];

export type Filters = {
  q: string;
  category: Category | null;
  inStock: boolean;
  sort: Sort;
  page: number;
};

export function parseFilters(params: URLSearchParams): Filters {
  const page = Number(params.get("page"));
  return {
    q: params.get("q") ?? "",
    category: categories.find((item) => item === params.get("category")) ?? null,
    inStock: params.get("inStock") === "true",
    sort: sorts.find((item) => item === params.get("sort")) ?? "recommended",
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

export function toSearchParams(filters: Filters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.q !== "") params.set("q", filters.q);
  if (filters.category) params.set("category", filters.category);
  if (filters.inStock) params.set("inStock", "true");
  if (filters.sort !== "recommended") params.set("sort", filters.sort);
  if (filters.page > 1) params.set("page", String(filters.page));
  return params;
}

export function useFilters() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = parseFilters(searchParams);

  function changeFilters(changes: Partial<Filters>, options?: { replace: boolean }) {
    setSearchParams(toSearchParams({ ...filters, page: 1, ...changes }), options);
  }

  return { filters, changeFilters };
}
```

**Line by line:**

1. `parseFilters` accepts any address and always returns valid filters. `?sort=banana&page=-3` becomes the default.
2. `toSearchParams` leaves out defaults, so the address stays short.
3. `{ ...filters, page: 1, ...changes }` has a clever order: each change goes back to page 1, **except** if the change is the page itself. This prevents the empty page from Lesson 99.

The two functions are pure, so they are easy to test (Lesson 126).

## Step 2: queries

```ts
// src/features/products/queries.ts
import { queryOptions } from "@tanstack/react-query";
import { ApiError, request } from "../../lib/http";
import { toSearchParams } from "./filters";
import type { Filters } from "./filters";
import type { Product, ProductPage } from "./types";

const retry = (count: number, error: Error) =>
  !(error instanceof ApiError && error.status < 500) && count < 2;

export function productsQuery(filters: Filters) {
  const params = toSearchParams(filters).toString();
  return queryOptions({
    queryKey: ["products", "list", params],
    queryFn: ({ signal }) => request<ProductPage>(`/api/products?${params}`, { signal }),
    staleTime: 60_000,
    retry,
  });
}

export function productQuery(slug: string) {
  return queryOptions({
    queryKey: ["products", "detail", slug],
    queryFn: ({ signal }) => request<Product>(`/api/products/${slug}`, { signal }),
    staleTime: 60_000,
    retry,
  });
}

export function productsByIdsQuery(ids: number[]) {
  return queryOptions({
    queryKey: ["products", "by-ids", ids],
    queryFn: ({ signal }) =>
      ids.length === 0
        ? []
        : request<Product[]>(`/api/products/by-ids?ids=${ids.join(",")}`, { signal }),
    retry,
  });
}
```

- All keys start with `"products"`. After an order, we can mark everything as old with one line.
- The list uses the finished text `params` as its key. Two addresses with the same filters share one entry.
- The products of the cart have no `staleTime`. There, prices should always be checked again.

## Step 3: picture and card

```tsx
// src/features/products/ProductPicture.tsx
import { cn } from "../../lib/cn";
import type { Category, Product } from "./types";

const colors: Record<Category, string> = {
  lamps: "bg-amber-100",
  desks: "bg-stone-200",
  chairs: "bg-teal-100",
  storage: "bg-sky-100",
};

type Props = { product: Product; className?: string };

function ProductPicture({ product, className }: Props) {
  return (
    <div
      aria-hidden="true"
      className={cn("grid place-items-center text-6xl", colors[product.category], className)}
    >
      {product.icon}
    </div>
  );
}

export default ProductPicture;
```

A real shop has photos. Then this component contains an `<img>` with `alt`, `srcSet` and `loading="lazy"` (Lesson 116), and no other file changes.

```tsx
// src/features/products/ProductCard.tsx
import { Link } from "react-router";
import { formatPrice } from "../../lib/money";
import ProductPicture from "./ProductPicture";
import type { Product } from "./types";

function ProductCard({ product }: { product: Product }) {
  return (
    <article className="group relative h-full overflow-hidden rounded-2xl border border-line bg-white transition hover:shadow-lg">
      <ProductPicture product={product} className="h-36" />
      <div className="p-4">
        <h2 className="font-semibold group-hover:underline">
          <Link to={`/products/${product.slug}`} className="after:absolute after:inset-0">
            {product.name}
          </Link>
        </h2>
        <p className="text-sm text-ink-soft">
          <span aria-hidden="true">★ </span>
          <span className="sr-only">Rating: </span>
          {product.rating} of 5
        </p>
        <p className="mt-2 flex items-baseline justify-between">
          <strong>{formatPrice(product.priceInCents)}</strong>
          {product.stock === 0 && <span className="text-sm text-red-700">Sold out</span>}
        </p>
      </div>
    </article>
  );
}

export default ProductCard;
```

**The trick with `after:absolute after:inset-0`:** the whole card should be clickable. If the link contained the complete card, a screen reader would read all of it as the name of the link. So only the name is the link, and an invisible layer (`::after`) makes its area as large as the card. For this, the card needs `relative`.

## Step 4: the filter panel

```tsx
// src/features/products/FilterPanel.tsx
import { sortNames, sorts } from "./filters";
import type { Filters, Sort } from "./filters";
import { categories, categoryNames } from "./types";
import type { Category } from "./types";

type Props = {
  filters: Filters;
  onChange: (changes: Partial<Filters>, options?: { replace: boolean }) => void;
};

const fieldStyle = "mt-1 h-11 w-full rounded-lg border border-stone-500 bg-white px-3";

function FilterPanel({ filters, onChange }: Props) {
  return (
    <search className="grid gap-4 sm:grid-cols-3">
      <label className="font-medium">
        Search
        <input
          type="search"
          defaultValue={filters.q}
          onChange={(event) => onChange({ q: event.target.value }, { replace: true })}
          className={fieldStyle}
        />
      </label>
      <label className="font-medium">
        Category
        <select
          value={filters.category ?? ""}
          onChange={(event) =>
            onChange({ category: (event.target.value || null) as Category | null })
          }
          className={fieldStyle}
        >
          <option value="">All</option>
          {categories.map((category) => (
            <option key={category} value={category}>
              {categoryNames[category]}
            </option>
          ))}
        </select>
      </label>
      <label className="font-medium">
        Sort by
        <select
          value={filters.sort}
          onChange={(event) => onChange({ sort: event.target.value as Sort })}
          className={fieldStyle}
        >
          {sorts.map((sort) => (
            <option key={sort} value={sort}>
              {sortNames[sort]}
            </option>
          ))}
        </select>
      </label>
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={filters.inStock}
          onChange={(event) => onChange({ inStock: event.target.checked })}
          className="size-5 accent-brand"
        />
        Only products in stock
      </label>
    </search>
  );
}

export default FilterPanel;
```

- The search field uses `defaultValue` and `replace` (Lesson 87).
- `as Sort` is acceptable here, because the values come from **our own** `<option>` elements two lines below. For data from outside, it would be wrong.
- The panel knows nothing about the address. It gets filters and reports changes. So you could use it in another place too.

## Step 5: the page

```ts
// src/lib/useDebouncedValue.ts
import { useEffect, useState } from "react";

export function useDebouncedValue<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
```

```tsx
// src/features/products/ProductsPage.tsx
import { startTransition, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { cn } from "../../lib/cn";
import { useDebouncedValue } from "../../lib/useDebouncedValue";
import Button from "../../ui/Button";
import FilterPanel from "./FilterPanel";
import ProductCard from "./ProductCard";
import { useFilters } from "./filters";
import { productsQuery } from "./queries";

const gridStyle = "grid grid-cols-2 gap-4 lg:grid-cols-3";

function LoadingCards() {
  return (
    <div className={gridStyle}>
      <p className="sr-only">Loading the products</p>
      {[1, 2, 3, 4, 5, 6].map((item) => (
        <div key={item} className="h-64 rounded-2xl bg-stone-200 motion-safe:animate-pulse" />
      ))}
    </div>
  );
}

function ProductsPage() {
  const { filters, changeFilters } = useFilters();
  const [formKey, setFormKey] = useState(0);
  const q = useDebouncedValue(filters.q);
  const { data, isPending, isPlaceholderData, refetch } = useQuery({
    ...productsQuery({ ...filters, q }),
    placeholderData: keepPreviousData,
  });

  function resetFilters() {
    changeFilters({ q: "", category: null, inStock: false, sort: "recommended" });
    startTransition(() => setFormKey(formKey + 1));
  }

  return (
    <>
      <title>Products | Home &amp; Desk</title>
      <h1 className="mb-4 text-2xl font-bold md:text-4xl">Our products</h1>
      <FilterPanel key={formKey} filters={filters} onChange={changeFilters} />

      <p role="status" className="my-4 text-ink-soft">
        {data && `${data.total} ${data.total === 1 ? "product" : "products"}`}
      </p>

      {isPending && <LoadingCards />}

      {!isPending && !data && (
        <div role="alert">
          <p className="mb-2">The products could not be loaded.</p>
          <Button onClick={() => refetch()}>Try again</Button>
        </div>
      )}

      {data?.total === 0 && (
        <div className="rounded-2xl border border-dashed border-stone-500 p-8 text-center">
          <p className="mb-4">Nothing fits to your filters.</p>
          <Button variant="secondary" onClick={resetFilters}>
            Remove all filters
          </Button>
        </div>
      )}

      {data && data.total > 0 && (
        <>
          <ul className={cn(gridStyle, isPlaceholderData && "opacity-50")}>
            {data.items.map((product) => (
              <li key={product.id}>
                <ProductCard product={product} />
              </li>
            ))}
          </ul>
          {data.pageCount > 1 && (
            <nav aria-label="Pages" className="mt-6 flex items-center justify-center gap-4">
              <Button
                variant="secondary"
                disabled={data.page === 1}
                onClick={() => changeFilters({ page: data.page - 1 })}
              >
                Previous
              </Button>
              Page {data.page} of {data.pageCount}
              <Button
                variant="secondary"
                disabled={data.page === data.pageCount}
                onClick={() => changeFilters({ page: data.page + 1 })}
              >
                Next
              </Button>
            </nav>
          )}
        </>
      )}
    </>
  );
}

export default ProductsPage;
```

**What to notice:**

1. **Four situations:** loading, error, nothing found, and products. Each one has its own part. Beginners often forget the third one, and the user sees an empty page.
2. **The gray boxes** have the same size as the real cards. So the page doesn't jump when the data arrives. This is called a **skeleton**.
3. **`formKey`:** the search field is uncontrolled, so it doesn't notice when the filters are reset. A new `key` creates a new panel with empty fields (Lesson 56).

   Why `startTransition`? React Router changes the address in a transition (Lesson 90). Without it, the new panel would appear a moment **before** the address changes, and take the old search text again. In the same transition, both arrive together. This bug was in the first version of this lesson, and only a test in a real browser found it.

4. **`data.page` and not `filters.page`:** if someone opens `?page=99`, the server answers with the last page. The buttons use the page that is really shown.

## Step 6: see it

Until the routes are finished, a small test page shows the catalog:

```tsx
// src/CatalogDemo.tsx
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import ProductsPage from "./features/products/ProductsPage";
import "./index.css";

const queryClient = new QueryClient();

function AddressLine() {
  const { pathname, search } = useLocation();
  return (
    <p className="mt-6 rounded bg-stone-200 p-2 font-mono text-sm break-all">
      {pathname + search}
    </p>
  );
}

function CatalogDemo() {
  return (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={["/products"]}>
        <Routes>
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/products/:slug" element={<p>This page comes in Lesson 125.</p>} />
        </Routes>
        <AddressLine />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

export default CatalogDemo;
```

## Exercises

**Exercise 1.** Add a filter "maximum price" to `Filters`, `parseFilters` and `toSearchParams`.

**Exercise 2.** What happens if you write `{ ...filters, ...changes, page: 1 }` in `changeFilters`?

**Exercise 3.** Load the next page already while the user looks at the current one.

## Solutions

**Exercise 1.**

```ts
// Filters
maxPriceInCents: number | null;

// parseFilters
const maxPrice = Number(params.get("maxPrice"));
maxPriceInCents: maxPrice > 0 ? maxPrice * 100 : null,

// toSearchParams
if (filters.maxPriceInCents) params.set("maxPrice", String(filters.maxPriceInCents / 100));
```

The server needs the filter too. In the address, we use euros, because people read it.

**Exercise 2.** The buttons "Next" and "Previous" stop working. The new page number is always overwritten with 1.

**Exercise 3.** As in Lesson 99:

```tsx
const queryClient = useQueryClient();
const nextPage = data && data.page < data.pageCount ? data.page + 1 : null;

useEffect(() => {
  if (nextPage) queryClient.prefetchQuery(productsQuery({ ...filters, q, page: nextPage }));
});
```

An effect without a dependency list is fine here. It runs often, but because of `staleTime`, no request is sent twice.
