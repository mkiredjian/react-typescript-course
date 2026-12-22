# Lesson 45: Components and JSX

Module 4, Chapter 1. The goal is to write your own components, and to know the rules of JSX.

::: tip How to run the examples in Module 4
Use the `shop` project from Lesson 6. Start it with `npm run dev`. The first line of each example, such as `// src/Welcome.tsx`, is the file name. Boxes marked **Live demo** run the same code here on the page, so you can click and type in them.
:::

## What is a component?

**A component is a function that returns UI.** You build small components and put them together, like building blocks.

```tsx
// src/Welcome.tsx
function Welcome() {
  return <h2>Welcome to my shop</h2>;
}

export default Welcome;
```

To show it, use it like an HTML tag in `App.tsx`:

```tsx
// src/App.tsx
import Welcome from "./Welcome";

function App() {
  return (
    <main>
      <Welcome />
      <Welcome />
    </main>
  );
}

export default App;
```

<LiveDemo name="l45-1/App" />

We wrote `Welcome` once and used it twice. `<Welcome />` tells React: "Call this function and put its result here."

**Three rules for components:**

1. The name starts with a **capital letter**. React treats `<welcome />` as an HTML element.
2. It returns JSX, or `null` to show nothing.
3. It is **pure** while rendering: with the same input, it returns the same output, and it changes nothing outside itself.

You may see older code with **class components** (`class App extends React.Component`). They still work, but new code uses functions. This course uses only functions.

## What is JSX?

JSX looks like HTML inside JavaScript. In TypeScript, files with JSX end in `.tsx`. JSX isn't HTML and it isn't text. As Lesson 3 showed, it becomes normal function calls:

| You write | It becomes, roughly |
| --- | --- |
| `<h2>Hello</h2>` | `jsx("h2", { children: "Hello" })` |
| `<Welcome />` | `jsx(Welcome, {})` |

Each call creates a small object that describes the UI. This is why you can store JSX in a variable, return it or pass it to a function.

## The rules of JSX

### 1. Return one element

```tsx
return (
  <h2>Laptop</h2>
  <p>$900</p>
);
```

This is an error. A function can't return two values. Put a parent around them. If you don't want an extra HTML element, use a **fragment**, `<>...</>`:

```tsx
return (
  <>
    <h2>Laptop</h2>
    <p>$900</p>
  </>
);
```

### 2. Close every tag

`<br />`, `<img />` and `<input />` need the slash.

### 3. Some names are different

| HTML | JSX | Why |
| --- | --- | --- |
| `class` | `className` | `class` is a JavaScript keyword |
| `for` | `htmlFor` | `for` is a JavaScript keyword |
| `onclick` | `onClick` | React uses camelCase |
| `style="color: red"` | `style={{ color: "red" }}` | Styles are an object |

The double braces in `style` are not special syntax. The outer pair means "JavaScript value", and the inner pair is an object.

### 4. Braces contain JavaScript expressions

```tsx
// src/ProductInfo.tsx
const product = {
  name: "Laptop",
  price: 899.5,
  imageUrl: "https://picsum.photos/id/0/200/120",
};

function ProductInfo() {
  const priceWithTax = product.price * 1.2;

  return (
    <article>
      {/* This is a comment in JSX */}
      <h2>{product.name.toUpperCase()}</h2>
      <img src={product.imageUrl} alt={product.name} width={200} height={120} />
      <p style={{ fontWeight: "bold" }}>${priceWithTax.toFixed(2)}</p>
    </article>
  );
}

export default ProductInfo;
```

What the browser shows: the heading `LAPTOP`, an image, and `$1079.40` in bold.

**Line by line:**

1. The data is outside the component, because it never changes.
2. `priceWithTax` is a normal calculation before the `return`.
3. `{product.name.toUpperCase()}` inserts a text.
4. `src={product.imageUrl}` sends a value to an attribute. There are **no quotes** around the braces.
5. `$` is a normal character, and `{...}` after it inserts the number.

### What can you put in braces?

| Value | What React shows |
| --- | --- |
| Text and numbers | The value |
| JSX | The element |
| An array | Each element, one after another |
| `true`, `false`, `null`, `undefined` | Nothing |
| An object | **An error**: "Objects are not valid as a React child" |

If you see that error, you probably wrote `{product}` instead of `{product.name}`.

## A component tree

Real pages are trees of components:

```text
App
├── Header
├── ProductInfo
└── Footer
```

**When should you create a new component?** When a part has its own job, when you need it more than once, or when a file becomes hard to read. Don't split everything at the start.

**Never define a component inside another component.** React sees a new component in every render, so it throws away the old one, including its state. Define components at the top level of a file.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `<div class="card">` | `<div className="card">` |
| `<img src="{url}">` | `<img src={url} />` |
| `return` alone on a line, and the JSX on the next | JavaScript returns `undefined`. Write `return (` on the same line. |
| `{product}` for an object | Choose a property |

## Exercises

**Exercise 1.** Find four mistakes:

```tsx
function card() {
  return (
    <h2 class="title">Mouse</h2>
    <img src="mouse.jpg">
  );
}
```

**Exercise 2 (coding).** Create a `Profile` component. It has constants for a first name, a last name and a birth year, and shows the full name and the approximate age.

**Exercise 3 (coding).** Create `Header` and `Footer` and use them in `App`.

## Solutions

**Exercise 1.** The name needs a capital letter, `class` must be `className`, `<img>` isn't closed, and two elements need a parent. An `alt` text is missing too, which is a fifth problem for people who use screen readers.

**Exercise 2**

```tsx
// src/Profile.tsx
const firstName = "Anna";
const lastName = "Petrosyan";
const birthYear = 1995;
const age = new Date().getFullYear() - birthYear;

function Profile() {
  return (
    <section>
      <h2>
        {firstName} {lastName}
      </h2>
      <p>About {age} years old</p>
    </section>
  );
}

export default Profile;
```

The date is read **outside** the component. Inside, the result would depend on the moment of rendering, so the component would no longer be pure (rule 3).

**Exercise 3**

```tsx
// src/Header.tsx
function Header() {
  return <header>My shop</header>;
}

export default Header;
```

```tsx
// src/Footer.tsx
const year = new Date().getFullYear();

function Footer() {
  return <footer>© {year} My shop</footer>;
}

export default Footer;
```

In `App.tsx`, import both and write `<Header />` and `<Footer />` inside the `return`.
