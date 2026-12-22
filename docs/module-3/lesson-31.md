# Lesson 31: Objects, type aliases and interfaces

Module 3, Chapter 1. The goal is to describe the shape of your data. This is what you will do most often in React.

## Type alias

A **type alias** gives a name to a type:

```ts
type Product = {
  id: number;
  name: string;
  price: number;
};

const laptop: Product = { id: 1, name: "Laptop", price: 900 };

console.log(laptop.name);
```

Expected output:

```text
Laptop
```

Three things can go wrong, and TypeScript finds all of them.

**A missing property:**

```ts
type Product = { id: number; name: string };

const mouse: Product = { id: 2 };
```

TypeScript reports:

```text
error TS2741: Property 'name' is missing in type '{ id: number; }' but required in type 'Product'.
```

**An unknown property:**

```ts
type Product = { id: number; name: string };

const mouse: Product = { id: 2, name: "Mouse", colour: "black" };
```

TypeScript reports:

```text
error TS2353: Object literal may only specify known properties, and 'colour' does not exist in type 'Product'.
```

**A wrong type:**

```ts
type Product = { id: number; name: string };

const mouse: Product = { id: "2", name: "Mouse" };
```

TypeScript reports:

```text
error TS2322: Type 'string' is not assignable to type 'number'.
```

## Optional properties: `?`

```ts
type User = {
  name: string;
  phone?: string;
};

const anna: User = { name: "Anna" };
const ben: User = { name: "Ben", phone: "555-1234" };

console.log(anna.phone ?? "no phone", ben.phone);
```

Expected output:

```text
no phone 555-1234
```

`phone?: string` means that the property may be missing. Its type is `string | undefined`, so TypeScript makes you check before you use it.

**Use `?` only when a value can really be missing.** If you make everything optional "to be safe", you must check everything everywhere.

## Read-only properties

```ts
type Order = {
  readonly id: number;
  status: string;
};

const order: Order = { id: 7, status: "new" };

order.status = "paid";
order.id = 8;
```

TypeScript reports:

```text
error TS2540: Cannot assign to 'id' because it is a read-only property.
```

`readonly` is checked only while you write. Like all types, it disappears before the program runs. It also protects only the first level.

## Nested objects and lists

```ts
type Address = {
  city: string;
  country: string;
};

type Customer = {
  name: string;
  address: Address;
  orders: number[];
};

const customer: Customer = {
  name: "Anna",
  address: { city: "Yerevan", country: "Armenia" },
  orders: [101, 102],
};

console.log(customer.address.city, customer.orders.length);
```

Expected output:

```text
Yerevan 2
```

Give nested objects their own name. They are easier to read and to reuse.

## Interfaces

An **interface** also describes an object:

```ts
interface Product {
  id: number;
  name: string;
}

interface Book extends Product {
  author: string;
}

const book: Book = { id: 1, name: "Clean Code", author: "Robert Martin" };

console.log(book.author);
```

Expected output:

```text
Robert Martin
```

`extends` copies all properties and adds new ones.

**Java developers:** a TypeScript interface describes data. An object doesn't need the word `implements`. It is enough to have the right shape.

## `type` or `interface`?

| | `type` | `interface` |
| --- | --- | --- |
| Describe an object | Yes | Yes |
| Add properties to another | With `&` | With `extends` |
| Unions, such as `"a" \| "b"` | **Yes** | No |
| Tuples and simple types | **Yes** | Not directly |
| Two declarations with the same name | Error | They are joined |

Both work very well in React. **This course uses `type`**, because it can describe everything, including the unions we need all the time. If your team uses `interface` for props, follow your team. Consistency is more important than the choice.

## Objects with unknown keys

Sometimes you don't know the property names in advance:

```ts
const stock: Record<string, number> = {
  laptop: 5,
  mouse: 12,
};

stock.desk = 3;

console.log(Object.keys(stock).length);
```

Expected output:

```text
3
```

`Record<string, number>` means "any text as a key, and a number as the value". It is similar to `Map<String, Integer>` in Java.

## How you will use this in React

```tsx
type ProductCardProps = {
  name: string;
  price: number;
  discount?: number;
};

function ProductCard({ name, price, discount = 0 }: ProductCardProps) {
  return <p>{name}: ${price - discount}</p>;
}
```

Every component gets a type for its props. Optional props often receive a default value in the destructuring.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `{ name: string, price: number }` used as a value | Types describe, and values contain. `string` is not a value. |
| Making every property optional | Mark only what can really be missing |
| Writing the same shape in several files | Export the type once and import it |

## Exercises

**Exercise 1 (coding).** Write a type `Movie` with a title, a year, an optional rating and a list of actors.

**Exercise 2.** Find the two mistakes:

```ts
type Car = { brand: string; readonly year: number };
const car: Car = { brand: "BMW", year: 2020, color: "red" };
car.year = 2021;
```

**Exercise 3 (coding).** Write `describe(movie: Movie)`. It returns the title and the rating, or `not rated`.

## Solutions

**Exercises 1 and 3**

```ts
type Movie = {
  title: string;
  year: number;
  rating?: number;
  actors: string[];
};

function describe(movie: Movie): string {
  return `${movie.title}: ${movie.rating ?? "not rated"}`;
}

console.log(describe({ title: "Up", year: 2009, rating: 8.3, actors: [] }));
console.log(describe({ title: "Home Video", year: 2024, actors: ["Anna"] }));
```

Expected output:

```text
Up: 8.3
Home Video: not rated
```

We use `??` and not `||`, because a rating of `0` is a real value.

**Exercise 2.** `color` doesn't exist in `Car`, and `year` is read-only.
