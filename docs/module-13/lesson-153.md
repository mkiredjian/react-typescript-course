# Lesson 153: Clean code

Module 13, Chapter 2. The goal is code that a colleague understands at the first reading.

## Why?

Code is written once, and read very often: by colleagues, in reviews, and by you in six months. "Clean" doesn't mean "beautiful". It means: **the reader doesn't have to stop and think about what it means.**

All the rules below are only help for this one goal. If a rule makes a piece of code harder to read, leave the rule out.

## 1. Names that explain

```ts
// ❌ What is d? What is 2? What does "check" return?
const d = users.filter((u) => u.s === 2 && check(u));

// ✅
const activeAdmins = users.filter((user) => user.status === "active" && isAdmin(user));
```

| Kind | Rule | Example |
| --- | --- | --- |
| Boolean | A question: `is`, `has`, `can`, `should` | `isLoading`, `hasError` |
| Function | A verb | `calculateTotal`, `openDialog` |
| Event handler | `handle...`, and the prop is `on...` | `handleSubmit`, `onSubmit` |
| List | Plural | `products`, not `productList` |
| Number with a unit | The unit in the name | `timeoutMs`, `priceInCents` |
| Component | What it **is** | `PriceTag`, not `RenderPrice` |

Avoid empty words: `data`, `info`, `item`, `manager`, `helper`, `utils`. They fit everything, so they say nothing. A short name is good for a short distance: `(user) => user.name` is fine, and `i` in a small loop too.

If you can't find a good name, the function often does two things.

## 2. Values with a name

```ts
if (password.length < 12) ...          // why 12?
setTimeout(save, 86400000);            // how long is this?

const MIN_PASSWORD_LENGTH = 12;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
```

This is only for numbers with a meaning. `index + 1` or `width / 2` need no name.

## 3. Leave early

```tsx
// ❌ The interesting part is in the middle of everything
function Invoice({ invoice, user }: Props) {
  if (user) {
    if (invoice) {
      if (invoice.items.length > 0) {
        return <InvoiceTable items={invoice.items} />;
      } else {
        return <p>No items</p>;
      }
    } else {
      return <p>Loading...</p>;
    }
  } else {
    return <LoginLink />;
  }
}

// ✅ First all special cases, then the normal way
function Invoice({ invoice, user }: Props) {
  if (!user) return <LoginLink />;
  if (!invoice) return <p>Loading...</p>;
  if (invoice.items.length === 0) return <p>No items</p>;

  return <InvoiceTable items={invoice.items} />;
}
```

The reader can forget each special case after its line. But remember: **all hooks must be above the first `return`** (Lesson 59).

## 4. Make impossible states impossible

```ts
// ❌ 8 combinations, and only 4 of them make sense
type State = { isLoading: boolean; isError: boolean; isSuccess: boolean; data?: User };

// ✅ Exactly the possible ones
type State =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "success"; user: User };
```

What does `isLoading: true` and `isError: true` mean? Nobody knows, so each reader has to think about it. The second type doesn't allow the question.

## 5. Boolean props are difficult to read

```tsx
// ❌ What does true mean here?
<Button primary large outlined disabled />
formatDate(date, true, false);

// ✅
<Button variant="outline" size="large" disabled />
formatDate(date, { withTime: true, short: false });
```

`primary` and `outlined` could contradict each other. `variant` has exactly one value. In Java, you know the problem of `new User("Anna", true, false, null)`, and the builder as an answer. In TypeScript, an object is enough.

## 6. Small functions, but not too small

A function should do one thing on **one level**:

```ts
// ❌ High level and tiny details mixed
async function handleCheckout() {
  const total = Math.round(items.reduce((s, i) => s + i.price * i.count, 0) * 1.2 * 100) / 100;
  await api.pay(total);
  document.querySelector("#cart")?.classList.add("empty");
}

// ✅ Reads like a summary
async function handleCheckout() {
  await api.pay(calculateTotal(items));
  clearCart();
}
```

But don't cut everything into pieces of two lines. If you have to jump through ten files to understand one click, it isn't simpler. Ask: "Does the name tell me enough so that I **don't** have to look inside?" If yes, it was a good cut.

## 7. Comments: the why, not the what

```ts
// ❌ Repeats the code
// Set loading to true
setIsLoading(true);

// ✅ Explains what the code can't say
// Safari sends "change" twice for the date field, so we compare the value first
if (value === lastValue) return;
```

The best comment is a better name. The second best explains a reason: a strange browser, a rule of the customer, a link to the ticket. Delete old code instead of commenting it out. Git remembers it.

## 8. Repetition: wait for the third time

Copying the same rule is dangerous: one place is changed, and the other one is forgotten. But two pieces of code that only **look** the same today are something else:

```tsx
<CustomerCard name={...} email={...} />
<SupplierCard name={...} email={...} />
```

If you put them together, you soon get `<Card isSupplier showTax hideEmail />`. The rule of thumb is: **write it twice, and combine it the third time**, when you know what really is the same. A wrong abstraction is more expensive than a repetition.

Ask: "If the rule for A changes, must B change too?" Only then do they belong together.

## A complete example

The following code works. But would you like to change something in it?

```tsx
// src/before/List.tsx
import { useEffect, useState } from "react";

// ❌ An example of code that is difficult to read
export function List({ data, f, x }: { data: any[]; f?: boolean; x: (d: any) => void }) {
  const [arr, setArr] = useState<any[]>([]);
  const [s, setS] = useState("");
  useEffect(() => {
    let r = data;
    if (s) {
      r = r.filter((i) => i.n.toLowerCase().indexOf(s.toLowerCase()) != -1);
    }
    if (f) {
      r = r.filter((i) => i.st == 1);
    }
    setArr(r);
  }, [data, s, f]);
  return (
    <div>
      <input placeholder="Search" value={s} onChange={(e) => setS(e.target.value)} />
      {arr.length > 0 ? (
        <ul>
          {arr.map((i, k) => (
            <li key={k} onClick={() => x(i)}>
              {i.n} {i.st == 1 ? <b>in stock</b> : i.st == 2 ? <i>soon</i> : null}
            </li>
          ))}
        </ul>
      ) : (
        <div>nothing</div>
      )}
    </div>
  );
}
```

Take a minute and write down what you would change. Then read on.

```ts
// src/product.ts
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
```

```tsx
// src/ProductList.tsx
import { useState } from "react";
import { filterProducts } from "./product";
import type { Product } from "./product";

type Props = {
  products: Product[];
  onlyInStock?: boolean;
  onSelect: (product: Product) => void;
};

const availabilityTexts = { "in-stock": "in stock", soon: "soon", "sold-out": "sold out" };

function ProductList({ products, onlyInStock = false, onSelect }: Props) {
  const [search, setSearch] = useState("");
  const visibleProducts = filterProducts(products, { search, onlyInStock });

  return (
    <>
      <label>
        Search{" "}
        <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
      </label>
      {visibleProducts.length === 0 && <p>No products found.</p>}
      <ul>
        {visibleProducts.map((product) => (
          <li key={product.id}>
            <button type="button" onClick={() => onSelect(product)}>
              {product.name}
            </button>{" "}
            {availabilityTexts[product.availability]}
          </li>
        ))}
      </ul>
    </>
  );
}

export default ProductList;
```

```tsx
// src/ProductDemo.tsx
import { useState } from "react";
import ProductList from "./ProductList";
import type { Product } from "./product";

const products: Product[] = [
  { id: "a", name: "Desk lamp", availability: "in-stock" },
  { id: "b", name: "Floor lamp", availability: "soon" },
  { id: "c", name: "Desk", availability: "sold-out" },
];

function ProductDemo() {
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [selected, setSelected] = useState<Product | null>(null);

  return (
    <>
      <label>
        <input
          type="checkbox"
          checked={onlyInStock}
          onChange={(event) => setOnlyInStock(event.target.checked)}
        />{" "}
        Only in stock
      </label>
      <br />
      <ProductList products={products} onlyInStock={onlyInStock} onSelect={setSelected} />
      <p>Selected: {selected?.name ?? "nothing"}</p>
    </>
  );
}

export default ProductDemo;
```

<LiveDemo name="l153-1/ProductDemo" />

**What is different, and why?**

| Before | After | Reason |
| --- | --- | --- |
| `f`, `x`, `arr`, `st == 1` | Real names, and texts instead of numbers | Nobody has to guess |
| `any` | `Product` | TypeScript can help |
| `useEffect` and a second state | Calculated while rendering | One render less, and it can't be out of date (Lesson 62) |
| The filter in the component | `filterProducts` | Can be tested without React |
| `<li onClick>` | `<button>` | Works with the keyboard |
| `key={k}` | `key={product.id}` | Lesson 49 |
| Two `? :` inside each other | An object with texts | A new value is one new line |
| Only a `placeholder` | A `<label>` | Screen readers |

```ts
// src/product.test.ts
import { expect, it } from "vitest";
import { filterProducts } from "./product";
import type { Product } from "./product";

const lamp: Product = { id: "a", name: "Desk lamp", availability: "in-stock" };
const desk: Product = { id: "b", name: "Desk", availability: "sold-out" };

it.each([
  { search: "", onlyInStock: false, expected: [lamp, desk] },
  { search: " LAMP ", onlyInStock: false, expected: [lamp] },
  { search: "desk", onlyInStock: true, expected: [lamp] },
  { search: "chair", onlyInStock: false, expected: [] },
])("finds products for '$search' (in stock: $onlyInStock)", ({ expected, ...filter }) => {
  expect(filterProducts([lamp, desk], filter)).toEqual(expected);
});
```

## How to clean up without breaking anything

1. **Write tests first**, if there are none (Lesson 145).
2. **Small steps.** One change, run the tests, commit. Not everything at once.
3. **Don't mix it with new functions.** One commit "rename", another commit "new filter". Then the review is easy.
4. **The boy scout rule:** leave each file a little cleaner than you found it. You don't need a "cleaning month" that nobody pays for.

Don't clean code that works, that nobody changes and that will soon be deleted.

## Common mistakes

| Mistake | Better |
| --- | --- |
| Clever one-liners | Three simple lines |
| Comments that explain bad names | Better names |
| Everything into `utils.ts` | A file with a topic: `money.ts`, `dates.ts` |
| Discussing style in each review | Prettier and Oxlint decide (Lesson 143) |

## Exercises

**Exercise 1.** Find better names: `const list2 = getData(true)`, `function doIt()`, `const flag = cart.length === 0`, `const time = 5000`.

**Exercise 2.** Simplify:

```tsx
{user ? (user.isPremium ? <Gold /> : user.isTrial ? <Trial /> : <Normal />) : null}
```

**Exercise 3.** Look at a component that you wrote in Module 4 or 5. Change three things. Which rule from this lesson did you use?

## Solutions

**Exercise 1.** For example `const archivedOrders = getOrders({ archived: true })`, `sendInvoice()`, `isCartEmpty`, `timeoutMs`.

**Exercise 2.** The three possibilities exclude each other, so one property is better than two booleans:

```tsx
const badges = { premium: <Gold />, trial: <Trial />, normal: <Normal /> };

{user && badges[user.plan]}
```
