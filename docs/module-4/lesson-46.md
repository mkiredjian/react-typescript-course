# Lesson 46: Props

Module 4, Chapter 1. The goal is to send data into a component, and to describe that data with TypeScript.

## Why props?

The `Welcome` component always shows the same text. Real components must show different data. **Props** are the inputs of a component, just as parameters are the inputs of a function.

## A simple example

```tsx
// src/Greeting.tsx
type GreetingProps = {
  name: string;
};

function Greeting({ name }: GreetingProps) {
  return <p>Hello, {name}!</p>;
}

export default Greeting;
```

```tsx
// src/App.tsx
import Greeting from "./Greeting";

function App() {
  return (
    <main>
      <Greeting name="Anna" />
      <Greeting name="Ben" />
    </main>
  );
}

export default App;
```

<LiveDemo name="l46-1/App" />

**What happens:**

1. `<Greeting name="Anna" />` creates the object `{ name: "Anna" }`.
2. React calls `Greeting({ name: "Anna" })`.
3. The parameter `{ name }` takes the property out of the object.

**A component always receives one object.** `function Greeting(name: string)` is a common beginner's mistake.

## Sending different kinds of values

| Type | Example |
| --- | --- |
| Text | `name="Anna"` |
| Number | `price={900}` |
| Boolean | `inStock={true}`, or shorter: `inStock` |
| Array | `tags={["new", "sale"]}` |
| Object | `product={product}` |
| Function | `onSave={handleSave}` |

Only text can use quotes. Everything else needs braces.

## Optional props and default values

```tsx
// src/ProductCard.tsx
type ProductCardProps = {
  name: string;
  price: number;
  currency?: string;
  description?: string;
  isNew?: boolean;
};

function ProductCard({
  name,
  price,
  currency = "$",
  description,
  isNew = false,
}: ProductCardProps) {
  return (
    <article className="card">
      <h3>
        {name} {isNew && <small>NEW</small>}
      </h3>
      <p>
        {currency}
        {price.toFixed(2)}
      </p>
      <p>{description ?? "No description"}</p>
    </article>
  );
}

export default ProductCard;
```

```tsx
// src/App.tsx
import ProductCard from "./ProductCard";

function App() {
  return (
    <main>
      <ProductCard name="Laptop" price={900} description="Fast and light" isNew />
      <ProductCard name="Mouse" price={20} currency="€" />
    </main>
  );
}

export default App;
```

<LiveDemo name="l46-2/App" />

- `name` and `price` are required. Without them, TypeScript reports an error.
- `currency?` is optional. `currency = "$"` is the value if nobody sends one.
- `description?` has no default, so its type is `string | undefined`, and we handle that with `??`.
- `isNew && <small>` shows the element only if `isNew` is true (Lesson 17).

Older code uses `ProductCard.defaultProps`. React 19 ignores it for function components, so always use default values in the destructuring.

## Sending a whole object

If you already have a product object, there are two styles.

**Style 1: separate props.** Good for small, general components:

```tsx
<ProductCard name={product.name} price={product.price} />
```

**Style 2: one object.** Good for components that belong to one kind of data:

```tsx
// src/ProductRow.tsx
type Product = {
  id: number;
  name: string;
  price: number;
};

type ProductRowProps = {
  product: Product;
};

function ProductRow({ product }: ProductRowProps) {
  return (
    <p>
      {product.name}: ${product.price}
    </p>
  );
}

export default ProductRow;
```

You may also see `<ProductCard {...product} />`, which sends every property as a prop. It is short, but the reader can't see what is sent. Use it carefully.

## Props are read-only

```tsx
function Price({ amount }: { amount: number }) {
  amount = amount * 1.2; // Don't do this
  return <p>{amount}</p>;
}
```

Data flows in one direction: **from the parent to the child**. A child must never change its props. Create a new variable instead: `const withTax = amount * 1.2`.

If the child needs to tell the parent something, the parent sends a function. Lesson 50 shows how.

## What about `React.FC`?

Older tutorials write `const Greeting: React.FC<GreetingProps> = ({ name }) => ...`. It works, but a normal function with typed props is simpler, and it supports generics. This course doesn't use `React.FC`.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `function Card(name: string)` | `function Card({ name }: CardProps)` |
| `price="900"` for a number | `price={900}` |
| Changing a prop | Create a new variable |
| Ten or more props | The component probably does too much. Split it. |

## Exercises

**Exercise 1 (coding).** Write `UserBadge` with a name, a role (`"admin"`, `"editor"` or `"viewer"`) and an optional city.

**Exercise 2.** Which lines are errors for `ProductCard`?

```tsx
<ProductCard name="Desk" />
<ProductCard name="Desk" price={300} color="brown" />
<ProductCard name="Desk" price={300} isNew={false} />
```

**Exercise 3 (coding).** Write `Discount` with `price` and `percent` (default 10). It shows the old and the new price.

## Solutions

**Exercise 1**

```tsx
// src/UserBadge.tsx
type UserBadgeProps = {
  name: string;
  role: "admin" | "editor" | "viewer";
  city?: string;
};

function UserBadge({ name, role, city }: UserBadgeProps) {
  return (
    <p>
      {name} ({role}){city && `, ${city}`}
    </p>
  );
}

export default UserBadge;
```

The union for `role` prevents typos such as `"amdin"`.

**Exercise 2.** The first (no price) and the second (`color` doesn't exist). The third is correct.

**Exercise 3**

```tsx
// src/Discount.tsx
type DiscountProps = {
  price: number;
  percent?: number;
};

function Discount({ price, percent = 10 }: DiscountProps) {
  const newPrice = price - (price * percent) / 100;

  return (
    <p>
      <del>${price.toFixed(2)}</del> ${newPrice.toFixed(2)}
    </p>
  );
}

export default Discount;
```

`<Discount price={200} />` shows ~~$200.00~~ $180.00.
