# Lesson 97: Query keys and fresh data

Module 8, Chapter 2. The goal is to control what is stored in the cache, and how long it is good.

## The key is like a list of dependencies

Everything that changes the **answer** must be in the key:

```tsx
useQuery({
  queryKey: ["products", productId],
  queryFn: () => fetchProduct(productId),
});
```

If `productId` changes from 1 to 2, the key changes, and the library loads product 2. Product 1 stays in the cache.

```text
Cache
├── ["products"]                      [Laptop, Mouse, Desk]
├── ["products", 1]                   Laptop
├── ["products", 2]                   Mouse
└── ["products", { q: "de" }]         [Desk]
```

**Original:**

```tsx
useQuery({
  queryKey: ["product"], // ❌ the same key for all products
  queryFn: () => fetchProduct(productId),
});
```

**Improved:** `queryKey: ["products", productId]`.

**The difference:** with the first version, all products share one place in the cache. After opening the mouse, the user still sees the laptop.

Order the parts from general to special. You will see in Lesson 98 why: with `["products"]` you can address everything below it.

## `staleTime`: how long is the data fresh?

```text
request finished          staleTime is over                 not used for gcTime
      │                          │                                  │
      ▼        fresh             ▼             stale                ▼
      ├──────────────────────────┼──────────────────────────────────┤ deleted
        no new request             shown, and checked again
```

- **Fresh:** the cache is used, and no request is sent.
- **Stale:** the cache is shown, **and** a check runs in the background.

<video controls preload="none" poster="/videos/lesson-97-demo-1.jpg" src="/videos/lesson-97-demo-1.mp4"></video>

`staleTime` is 0 by default, so everything is stale immediately. `gcTime` is 5 minutes, and it starts when no component uses the entry any more.

```tsx
// src/queries.ts
import { queryOptions } from "@tanstack/react-query";
import { request } from "./http";

export type Product = { id: number; name: string; price: number };

export function productQuery(id: number, staleTime: number) {
  return queryOptions({
    queryKey: ["products", id],
    queryFn: ({ signal }) => request<Product>(`/api/products/${id}`, { signal }),
    staleTime,
  });
}

export function searchQuery(text: string) {
  return queryOptions({
    queryKey: ["products", { q: text }],
    queryFn: ({ signal }) =>
      request<Product[]>(`/api/products?${new URLSearchParams({ q: text })}`, { signal }),
  });
}
```

```ts
// src/http.ts
import { fetch } from "./server"; // remove this line to use the real fetch

export async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
  return response.json();
}
```

```tsx
// src/FreshDemo.tsx
import { useState } from "react";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import NetworkLog from "./NetworkLog";
import { productQuery } from "./queries";

const queryClient = new QueryClient();

function ProductDetails({ id, staleTime }: { id: number; staleTime: number }) {
  const { data, isPending, isError, isFetching } = useQuery(productQuery(id, staleTime));

  if (isPending) return <p>Loading for the first time...</p>;
  if (isError) return <p role="alert">This product could not be loaded.</p>;
  return (
    <p>
      {data.name}: €{data.price} {isFetching && "(checking...)"}
    </p>
  );
}

function FreshDemo() {
  const [id, setId] = useState(1);
  const [staleTime, setStaleTime] = useState(0);

  return (
    <QueryClientProvider client={queryClient}>
      <label>
        Fresh for{" "}
        <select value={staleTime} onChange={(event) => setStaleTime(Number(event.target.value))}>
          <option value={0}>0 seconds (default)</option>
          <option value={20_000}>20 seconds</option>
        </select>
      </label>
      <div>
        {[1, 2, 3].map((item) => (
          <button key={item} aria-pressed={item === id} onClick={() => setId(item)}>
            Product {item}
          </button>
        ))}
      </div>
      <ProductDetails id={id} staleTime={staleTime} />
      <NetworkLog />
    </QueryClientProvider>
  );
}

export default FreshDemo;
```

<LiveDemo name="l97-1/FreshDemo" />

**Try this:** open all three products, and then again. The second time there is no loading text, but still a request for each click. Now choose 20 seconds and click again: no more requests.

### Which value is good?

| Data | `staleTime` |
| --- | --- |
| Countries, categories | `Infinity`, or some hours |
| Products, profiles | 1–5 minutes |
| Orders, messages | 0–30 seconds |
| Stock prices | 0, together with `refetchInterval: 5000` |

Many teams set a default for the whole app:

```tsx
const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 60_000 } },
});
```

## `queryOptions`: key and function together

`queryOptions` returns the same object that you give it. But it connects the key with the type of the data. So you can use the options in several places, and TypeScript knows everything:

```tsx
useQuery(productQuery(5, 0));
queryClient.prefetchQuery(productQuery(5, 0)); // load it before it is needed
const product = queryClient.getQueryData(productQuery(5, 0).queryKey); // Product | undefined
```

**Prefetching** makes an app feel very fast. When the mouse is over a link, load the page behind it: `onMouseEnter={() => queryClient.prefetchQuery(...)}`.

## A search field

```ts
// src/useDebouncedValue.ts
import { useEffect, useState } from "react";

export function useDebouncedValue<T>(value: T, delay = 400): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
```

```tsx
// src/SearchDemo.tsx
import { useState } from "react";
import {
  QueryClient,
  QueryClientProvider,
  keepPreviousData,
  useQuery,
} from "@tanstack/react-query";
import NetworkLog from "./NetworkLog";
import { searchQuery } from "./queries";
import { useDebouncedValue } from "./useDebouncedValue";

const queryClient = new QueryClient();

function Search() {
  const [text, setText] = useState("");
  const query = useDebouncedValue(text.trim());

  const { data, isError, isFetching, isPlaceholderData } = useQuery({
    ...searchQuery(query),
    enabled: query !== "",
    placeholderData: keepPreviousData,
  });

  return (
    <>
      <label>
        Search <input value={text} onChange={(event) => setText(event.target.value)} />
      </label>{" "}
      {isFetching && "Searching..."}
      {query === "" && <p>Write the name of a product, for example "desk".</p>}
      {isError && <p role="alert">The search doesn't work at the moment.</p>}
      {query !== "" && data && (
        <ul style={{ opacity: isPlaceholderData ? 0.5 : 1 }}>
          {data.map((product) => (
            <li key={product.id}>{product.name}</li>
          ))}
          {data.length === 0 && <li>Nothing found</li>}
        </ul>
      )}
    </>
  );
}

function SearchDemo() {
  return (
    <QueryClientProvider client={queryClient}>
      <Search />
      <NetworkLog />
    </QueryClientProvider>
  );
}

export default SearchDemo;
```

<LiveDemo name="l97-2/SearchDemo" />

Three options work together:

| Part | Effect |
| --- | --- |
| `useDebouncedValue` (Lesson 70) | One request after a pause, not one per letter |
| `enabled: query !== ""` | No request without a search text |
| `placeholderData: keepPreviousData` | The old results stay until the new ones arrive, so the page doesn't jump |

**Race conditions** (Lesson 61) can't happen here. Each text has its own entry in the cache, and the component always shows the entry of the **current** text.

`enabled` is also the tool for requests that depend on each other:

```tsx
const { data: user } = useQuery(userQuery);
const { data: orders } = useQuery({
  queryKey: ["orders", user?.id],
  queryFn: user ? () => fetchOrders(user.id) : skipToken,
});
```

`skipToken` means "don't run yet". It is better than `enabled` here, because TypeScript knows that `user` exists inside the function.

## Choosing a part of the data: `select`

```tsx
const { data: count } = useQuery({
  ...productsQuery,
  select: (products) => products.length,
});
```

The complete list stays in the cache, but this component gets only the number. It renders again only if the **number** changes.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| A value is used in `queryFn`, but is missing in the key | Add it |
| `["products", 1]` and `["products", "1"]` | These are two entries. Convert the parameter to a number first |
| `staleTime` and `gcTime` confused | `staleTime`: when to check again. `gcTime`: when to delete |
| `refetch()` after changing a filter | Not needed. Put the filter into the key |

## Exercises

**Exercise 1.** Write the key for a list of orders with the filter `status` and the page number `page`.

**Exercise 2.** The list of countries never changes. Which option avoids all further requests while the page is open?

**Exercise 3.** Why does nothing change on the screen when the user clicks on "Office"?

```tsx
const [category, setCategory] = useState("all");
const { data } = useQuery({
  queryKey: ["products"],
  queryFn: () => fetchProducts(category),
});
```

## Solutions

**Exercise 1.** `["orders", { status, page }]`. The order of the properties inside an object doesn't matter.

**Exercise 2.** `staleTime: Infinity`.

**Exercise 3.** `category` is missing in the key. The key stays the same, so the library has no reason to load. Write `["products", { category }]`.
