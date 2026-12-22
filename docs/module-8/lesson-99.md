# Lesson 99: Pagination and infinite lists

Module 8, Chapter 2. The goal is to show large lists in small parts.

## Why not load everything?

Ten thousand products mean a slow database, a large answer, and a slow page. So the server sends one part, a **page**:

```text
GET /api/books?page=2
```

```json
{
  "items": [{ "id": 6, "title": "Book 6" }],
  "page": 2,
  "pageCount": 5
}
```

The number of pages must come from the server, because the browser sees only one part. In Spring Data, a `Page<Book>` contains the same information.

## Pages with buttons

```ts
// src/books.ts
import { fetch } from "./server"; // remove this line to use the real fetch

export type Book = { id: number; title: string };
export type BookPage = { items: Book[]; page: number; pageCount: number };

export async function fetchBooks(page: number, signal?: AbortSignal): Promise<BookPage> {
  const response = await fetch(`/api/books?page=${page}`, { signal });
  if (!response.ok) throw new Error("The books could not be loaded");
  return response.json();
}
```

```tsx
// src/PagesDemo.tsx
import { useEffect, useState } from "react";
import {
  QueryClient,
  QueryClientProvider,
  keepPreviousData,
  queryOptions,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import NetworkLog from "./NetworkLog";
import { fetchBooks } from "./books";

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 60_000 } },
});

const booksQuery = (page: number) =>
  queryOptions({
    queryKey: ["books", { page }],
    queryFn: ({ signal }) => fetchBooks(page, signal),
  });

function Books() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const { data, isPending, isError, isPlaceholderData } = useQuery({
    ...booksQuery(page),
    placeholderData: keepPreviousData,
  });

  const hasNext = data !== undefined && page < data.pageCount;

  useEffect(() => {
    if (hasNext) queryClient.prefetchQuery(booksQuery(page + 1));
  }, [hasNext, page, queryClient]);

  if (isPending) return <p>Loading...</p>;
  if (isError) return <p role="alert">The books could not be loaded.</p>;

  return (
    <>
      <ul style={{ opacity: isPlaceholderData ? 0.5 : 1 }}>
        {data.items.map((book) => (
          <li key={book.id}>{book.title}</li>
        ))}
      </ul>
      <button disabled={page === 1} onClick={() => setPage(page - 1)}>
        Previous
      </button>
      <button disabled={isPlaceholderData || !hasNext} onClick={() => setPage(page + 1)}>
        Next
      </button>{" "}
      Page {page} of {data.pageCount}
    </>
  );
}

function PagesDemo() {
  return (
    <QueryClientProvider client={queryClient}>
      <Books />
      <NetworkLog />
    </QueryClientProvider>
  );
}

export default PagesDemo;
```

<LiveDemo name="l99-1/PagesDemo" />

**Three ideas:**

1. **The page number is in the key.** Each page has its own place in the cache, so going back is immediate.
2. **`keepPreviousData`** shows the old page until the new one arrives. Without it, the list would disappear for a moment, and the buttons would jump.
3. **Prefetching:** while the user reads page 1, page 2 is already loaded. Look at the log. That is why "Next" feels immediate.

An effect is correct for the prefetch, because it reacts to what is **on the screen**, not to a click.

In a real app, keep the page number in the address: `?page=2` with `useSearchParams` (Lesson 87). Then a refresh and the Back button work too.

## An infinite list

Social networks have no page buttons. New items are added at the end:

```tsx
// src/InfiniteDemo.tsx
import {
  QueryClient,
  QueryClientProvider,
  useInfiniteQuery,
} from "@tanstack/react-query";
import NetworkLog from "./NetworkLog";
import { fetchBooks } from "./books";

const queryClient = new QueryClient();

function Books() {
  const { data, isPending, isError, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useInfiniteQuery({
      queryKey: ["books", "infinite"],
      queryFn: ({ pageParam, signal }) => fetchBooks(pageParam, signal),
      initialPageParam: 1,
      getNextPageParam: (lastPage) =>
        lastPage.page < lastPage.pageCount ? lastPage.page + 1 : undefined,
    });

  if (isPending) return <p>Loading...</p>;
  if (isError) return <p role="alert">The books could not be loaded.</p>;

  const books = data.pages.flatMap((page) => page.items);

  return (
    <>
      <ul className="card" style={{ maxHeight: 180, overflowY: "auto" }}>
        {books.map((book) => (
          <li key={book.id}>{book.title}</li>
        ))}
      </ul>
      <p>{books.length} books on the page</p>
      <button disabled={!hasNextPage || isFetchingNextPage} onClick={() => fetchNextPage()}>
        {isFetchingNextPage ? "Loading..." : hasNextPage ? "Load more" : "That is everything"}
      </button>
    </>
  );
}

function InfiniteDemo() {
  return (
    <QueryClientProvider client={queryClient}>
      <Books />
      <NetworkLog />
    </QueryClientProvider>
  );
}

export default InfiniteDemo;
```

<LiveDemo name="l99-2/InfiniteDemo" />

**Line by line:**

1. `initialPageParam` is the first page number.
2. `getNextPageParam` looks at the last answer and returns the next number, or `undefined` if there are no more pages. `hasNextPage` comes from this.
3. `data.pages` is a list **of pages**. `flatMap` makes one list from it (Lesson 19 explains `map`; `flatMap` also removes one level of arrays).

### Load automatically while scrolling

Replace the button with an `IntersectionObserver`. It tells you when an element becomes visible:

```tsx
// src/LoadMoreMarker.tsx
import { useEffect, useEffectEvent, useRef } from "react";

function LoadMoreMarker({ onVisible }: { onVisible: () => void }) {
  const markerRef = useRef<HTMLDivElement>(null);
  const handleVisible = useEffectEvent(onVisible);

  useEffect(() => {
    const marker = markerRef.current;
    if (!marker) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) handleVisible();
    });
    observer.observe(marker);
    return () => observer.disconnect();
  }, []);

  return <div ref={markerRef} style={{ height: 1 }} />;
}

export default LoadMoreMarker;
```

```tsx
{hasNextPage && !isFetchingNextPage && <LoadMoreMarker onVisible={fetchNextPage} />}
```

The marker exists only when loading makes sense. After each page, a new marker appears. If it is still visible, it loads the next page at once. `useEffectEvent` always calls the newest function without starting the effect again (Lesson 62).

## Which one is better?

| | Pages | "Load more" button | Automatic |
| --- | --- | --- | --- |
| Find something again | Good | Medium | Bad |
| Share a position | Yes, `?page=3` | Difficult | Difficult |
| Reach the footer of the page | Yes | Yes | Almost impossible |
| Keyboard and screen reader | Good | Good | Needs extra work |
| Good for | Tables, shops, admin areas | Lists on a phone | News, photos |

If you are not sure, use pages or a "Load more" button.

With very long lists, also remember the DOM. After 50 pages there are thousands of elements. Combine the infinite list with a virtual list (Lesson 80).

## Page number or cursor?

If someone adds a book while the user is reading, everything moves by one. Then the last book of page 1 appears again on page 2. With an infinite list, this gives duplicate keys.

APIs with a lot of changes use a **cursor**: "give me 20 items after the item with the id 812".

```text
GET /api/messages?after=812&limit=20   →   { "items": [...], "nextCursor": 832 }
```

For the infinite query, only one line is different: `getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined`.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| The page number is missing in the key | All pages overwrite each other |
| The filter changes, but the page stays 7 | Set the page to 1 together with the filter |
| Loading everything and showing only 10 | The server must divide the list |
| Clicking "Next" many times while loading | `disabled={isPlaceholderData}` |

## Exercises

**Exercise 1.** The server sends `{ items, total, limit }`. Calculate the number of pages.

**Exercise 2.** The user is on page 5 and searches for "react". There are only two results, but the page is empty. Why?

**Exercise 3.** Which type of list do you choose? (a) Invoices in an admin area. (b) A chat with old messages. (c) Search results in a shop.

## Solutions

**Exercise 1.** `Math.ceil(total / limit)`

**Exercise 2.** The app asks for page 5 of the search results, and it doesn't exist. Go back to page 1 when the search text changes.

**Exercise 3.** (a) Pages. (b) Infinite with a cursor, because new messages arrive all the time. (c) Pages or "Load more", so that people can find a product again.

## Chapter 2 review

**Key takeaways**

- Data from a server is only a copy. A library for server data loads, shares and refreshes it.
- The key contains everything that changes the answer.
- `staleTime` decides when to ask again, and `isPending` means "no data yet".
- After a change, invalidate the queries that are affected.

**Terminology**

| Term | Meaning |
| --- | --- |
| Cache | A store for answers that were already loaded |
| Query key | The name of an entry in the cache |
| Stale | Usable, but it should be checked again |
| Mutation | A request that changes data |
| Invalidation | Marking entries in the cache as old |
| Optimistic update | Showing the result before the server has answered |
| Cursor | A position in a list, used instead of a page number |

**Knowledge assessment**

1. Why does a query run again when the user returns to the tab?
2. What is the difference between `staleTime` and `gcTime`?
3. Which entries does `invalidateQueries({ queryKey: ["orders"] })` include?
4. When is an optimistic update a bad idea?

::: details Show the answers
1. The data is stale by default, and it may have changed in the meantime.
2. `staleTime` says how long data needs no check. `gcTime` says how long unused data stays in memory.
3. All entries whose key starts with `"orders"`.
4. When the request often fails, or when the user relies on the result, for example with a payment.
:::
