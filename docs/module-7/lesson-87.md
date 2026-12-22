# Lesson 87: Search parameters

Module 7, Chapter 2. The goal is to keep filters, sorting and page numbers in the address.

## What problem do they solve?

A user filters a list: only office products, sorted by price. Then they press refresh, and everything is gone. They also can't send this view to a colleague.

If the filters are in the **address**, both problems disappear:

```text
/products?category=office&sort=price
          └────────────┬───────────┘
               search parameters
```

They come after `?`, are separated with `&`, and don't influence which route matches. In Spring they are `@RequestParam`.

## Path parameter or search parameter?

| | Path: `/products/42` | Search: `/products?sort=price` |
| --- | --- | --- |
| Answers | **What** do I see? | **How** do I see it? |
| Needed? | Yes, no page without it | No, there is a default |
| Examples | A product, a user | Filter, sorting, page number, search text |

## `useSearchParams`

It works like `useState`, but the value lives in the address:

```tsx
const [searchParams, setSearchParams] = useSearchParams();

searchParams.get("category"); // "office", or null if it is missing
```

`searchParams` is a `URLSearchParams` object, which is part of the browser.

```tsx
// src/FilterDemo.tsx
import { Link, Route, Routes, useSearchParams } from "react-router";
import DemoBrowser from "./DemoBrowser";

type Product = { id: number; name: string; category: string; price: number };

const products: Product[] = [
  { id: 1, name: "Laptop", category: "tech", price: 900 },
  { id: 2, name: "Mouse", category: "tech", price: 20 },
  { id: 3, name: "Desk", category: "office", price: 250 },
  { id: 4, name: "Lamp", category: "office", price: 40 },
];

type Sort = "name" | "price";

function parseSort(text: string | null): Sort {
  return text === "price" ? "price" : "name";
}

function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const category = searchParams.get("category") ?? "";
  const sort = parseSort(searchParams.get("sort"));

  const visible = products
    .filter((product) => category === "" || product.category === category)
    .toSorted((a, b) => (sort === "price" ? a.price - b.price : a.name.localeCompare(b.name)));

  function updateParam(name: string, value: string) {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      if (value === "") next.delete(name);
      else next.set(name, value);
      return next;
    });
  }

  return (
    <>
      <label>
        Category{" "}
        <select
          value={category}
          onChange={(event) => updateParam("category", event.target.value)}
        >
          <option value="">All</option>
          <option value="tech">Tech</option>
          <option value="office">Office</option>
        </select>
      </label>{" "}
      <label>
        Sort by{" "}
        <select value={sort} onChange={(event) => updateParam("sort", event.target.value)}>
          <option value="name">Name</option>
          <option value="price">Price</option>
        </select>
      </label>
      <ul>
        {visible.map((product) => (
          <li key={product.id}>
            {product.name}: €{product.price}
          </li>
        ))}
      </ul>
      {visible.length === 0 && <p>No products in this category.</p>}
      <Link to="/products?category=office&sort=price">Office products by price</Link>
    </>
  );
}

function FilterDemo() {
  return (
    <DemoBrowser start="/products">
      <Routes>
        <Route path="/products" element={<ProductsPage />} />
      </Routes>
    </DemoBrowser>
  );
}

export default FilterDemo;
```

<LiveDemo name="l87-1/FilterDemo" />

Watch the address field while you choose. Then use the arrows: the filters go back too. The link at the bottom sets both filters with one click.

**What is important here:**

1. There is **no `useState`**. The address is the only source, and the list is calculated from it (Lesson 62).
2. `updateParam` copies the old parameters first. Otherwise the new filter would delete the other one.
3. An empty value is deleted, so the address stays clean: `/products`, not `/products?category=`.

### Check the values

`get` returns `string | null`, and the text can be anything. `parseSort` accepts only what we know and uses `"name"` for everything else. So `?sort=banana` doesn't break the page.

**Original:**

```tsx
const sort = searchParams.get("sort") as Sort; // ❌ a lie: it may be null or "banana"
```

**Improved:**

```tsx
const sort = parseSort(searchParams.get("sort"));
```

**The difference:** `as` only silences TypeScript. `parseSort` really guarantees the type.

For numbers, do the same:

```ts
// src/parsePage.ts
export function parsePage(text: string | null): number {
  const page = Number(text);
  return Number.isInteger(page) && page >= 1 ? page : 1;
}
```

## A search field

A search field changes with **each letter**. If each letter creates an entry in the history, the user has to press Back six times to leave "laptop". Use `replace`:

```tsx
// src/SearchDemo.tsx
import { Route, Routes, useSearchParams } from "react-router";
import DemoBrowser from "./DemoBrowser";

const cities = ["Aleppo", "Beirut", "Berlin", "Gyumri", "Yerevan"];

function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("q") ?? "";
  const matches = cities.filter((city) => city.toLowerCase().includes(query.toLowerCase()));

  function handleChange(text: string) {
    setSearchParams(text === "" ? {} : { q: text }, { replace: true });
  }

  return (
    <>
      <label>
        City <input defaultValue={query} onChange={(event) => handleChange(event.target.value)} />
      </label>
      <p>{matches.length > 0 ? matches.join(", ") : "Nothing found"}</p>
    </>
  );
}

function SearchDemo() {
  return (
    <DemoBrowser start="/cities?q=ber">
      <Routes>
        <Route path="/cities" element={<SearchPage />} />
      </Routes>
    </DemoBrowser>
  );
}

export default SearchDemo;
```

<LiveDemo name="l87-2/SearchDemo" />

### Why `defaultValue` and not `value`?

This looks more natural, but it has a bug:

```tsx
<input value={query} onChange={(event) => handleChange(event.target.value)} /> // ❌
```

React Router updates the page in a **transition** (Lesson 78), so `query` changes a moment **after** the key press. In between, React puts the old text back into the field. Someone who types fast loses letters, and in the middle of a word the cursor jumps to the end.

With `defaultValue`, the field is uncontrolled (Lesson 54). It takes its first text from the address, and then the browser manages it. A `<select>` or a button doesn't have this problem, because nobody types in it.

The price: if the address changes in another way, for example with a link "Reset", the field keeps its text. Then clear it in the same step, or send the search with a button and a form.

### Other details

`setSearchParams({ q: text })` with an object replaces **all** parameters. That is fine here, because there is only one.

If a request is sent for each search, wait until the user stops typing (`useDebouncedValue`, Lesson 70).

## Several values for one name

`?color=red&color=blue` is allowed:

```tsx
searchParams.get("color");    // "red", only the first
searchParams.getAll("color"); // ["red", "blue"]
```

## State or address?

| Data | Where | Why |
| --- | --- | --- |
| Filter, sorting, page number, open tab | Address | The user wants to share it and go back |
| Text in a form that isn't sent yet | State | Nobody shares a half-finished form |
| An open menu, a hover effect | State | Not important after a refresh |
| Password, token, personal data | **Never** in the address | It is saved in the history, in server logs and in links |

Ask: "If a colleague opens this link, should they see the same?" If yes, use the address.

## One difference to `useState`

With `useState`, two updates with functions build on each other (Lesson 52). **`setSearchParams` doesn't do this:**

```tsx
updateParam("category", "tech");
updateParam("sort", "price"); // ❌ starts from the old address, so "category" is lost
```

Change both in one call:

```tsx
setSearchParams((previous) => {
  const next = new URLSearchParams(previous);
  next.set("category", "tech");
  next.set("sort", "price");
  return next;
});
```

This matters often: when a filter changes, the page number should go back to 1. Do both in the same call.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| The filter in the state **and** in the address | Two sources will differ one day. Keep only the address |
| `setSearchParams({ sort })` deletes the other filters | Copy the previous ones |
| `next = previous; next.set(...)` | Changes the old object. Create a new `URLSearchParams` |
| Two calls one after the other | One call with both changes |
| Each letter in the history | `{ replace: true }` |
| `value={query}` in a text field | Letters get lost. Use `defaultValue` |

## Exercises

**Exercise 1.** Path or search parameter? (a) The language of a help page. (b) "Only products in stock". (c) An invoice. (d) Page 3 of a list.

**Exercise 2.** What is the address after a click, if it was `/products?category=tech&page=4`?

```tsx
<button onClick={() => setSearchParams({ category: "office" })}>Office</button>
```

**Exercise 3.** Write `nextPage()`, which increases `page` by one and keeps all other parameters. Use `parsePage`.

## Solutions

**Exercise 1.** (a) Usually the path, `/de/help`, because it is another document. (b) Search. (c) Path. (d) Search.

**Exercise 2.** `/products?category=office`. The page number is gone. Here that is even useful, because the new list may have only one page.

**Exercise 3.**

```tsx
function nextPage() {
  setSearchParams((previous) => {
    const next = new URLSearchParams(previous);
    next.set("page", String(parsePage(previous.get("page")) + 1));
    return next;
  });
}
```
