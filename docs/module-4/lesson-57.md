# Lesson 57: Reusable components

Module 4, Chapter 5. The goal is to build small UI components that a whole team can use. This lesson also reviews Chapter 5.

## What makes a component reusable?

1. **It has one job.** A button is a button. It doesn't know about products.
2. **It receives everything through props.** It doesn't load data by itself.
3. **It has good default values.** The simplest use is short.
4. **It behaves like the HTML element that it replaces.**

## Step 1: a button with variants

```tsx
type ButtonProps = {
  variant?: "primary" | "secondary" | "danger";
  onClick?: () => void;
  children: ReactNode;
};
```

This works, until somebody needs `disabled`. Then `type="submit"`. Then `aria-label`. You would add HTML attributes one by one, forever.

## Step 2: accept all attributes of a real button

```tsx
// src/Button.tsx
import type { ComponentProps } from "react";

type ButtonProps = ComponentProps<"button"> & {
  variant?: "primary" | "secondary" | "danger";
  isLoading?: boolean;
};

function Button({
  variant = "secondary",
  isLoading = false,
  disabled = false,
  type = "button",
  className = "",
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      className={`btn btn-${variant} ${className}`}
      {...rest}
    >
      {isLoading ? "Please wait..." : children}
    </button>
  );
}

export default Button;
```

```tsx
// src/App.tsx
import { useState } from "react";
import Button from "./Button";

function App() {
  const [isSaving, setIsSaving] = useState(false);

  function handleSave() {
    setIsSaving(true);
    setTimeout(() => setIsSaving(false), 1500);
  }

  return (
    <main>
      <Button variant="primary" isLoading={isSaving} onClick={handleSave}>
        Save
      </Button>
      <Button>Cancel</Button>
      <Button variant="danger" title="This can't be undone">
        Delete
      </Button>
      <Button disabled>Not available</Button>
    </main>
  );
}

export default App;
```

<LiveDemo name="l57-1/App" />

**Line by line:**

1. `ComponentProps<"button">` is the type of **all** props of an HTML button: `onClick`, `title`, `aria-label` and many more.
2. `& { ... }` adds our own props.
3. We take out the props that need special treatment.
4. `...rest` collects everything else (Lesson 21), and `{...rest}` gives it to the real button.
5. `type = "button"` changes the browser's default. A normal `<button>` inside a form submits it, which often surprises people.
6. `isLoading` is ours. We take it out, so it never reaches the HTML element.

The same works for `"input"`, `"a"`, `"img"` and all other elements.

**What about `ref`?** In React 19, `ref` is a normal prop, so `...rest` passes it on too. In older code you will see `forwardRef`, which was necessary before. Module 5 explains refs.

## Step 3: a complete form field

A label, an input, an error message and the accessibility attributes always belong together:

```tsx
// src/TextField.tsx
import { useId } from "react";
import type { ComponentProps } from "react";

type TextFieldProps = Omit<ComponentProps<"input">, "id"> & {
  label: string;
  error?: string;
  hint?: string;
};

function TextField({ label, error, hint, ...rest }: TextFieldProps) {
  const id = useId();
  const message = error ?? hint;

  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <br />
      <input
        id={id}
        aria-invalid={error !== undefined}
        aria-describedby={message ? `${id}-message` : undefined}
        {...rest}
      />
      {message && (
        <p id={`${id}-message`} className={error ? "error" : "hint"}>
          {message}
        </p>
      )}
    </div>
  );
}

export default TextField;
```

```tsx
// src/FieldDemo.tsx
import { useState } from "react";
import TextField from "./TextField";

function FieldDemo() {
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");

  return (
    <form className="card">
      <TextField
        label="Email"
        type="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        error={email !== "" && !email.includes("@") ? "The @ is missing" : undefined}
      />
      <TextField
        label="City"
        hint="Optional"
        value={city}
        onChange={(event) => setCity(event.target.value)}
      />
    </form>
  );
}

export default FieldDemo;
```

<LiveDemo name="l57-2/FieldDemo" />

- `useId()` creates a unique id, so you can use the component many times on a page. Module 5 covers it.
- `Omit<..., "id">` prevents others from sending their own id, because we need ours.
- Now every field in the app has a correct label and error text, and nobody has to think about it.

Compare this with the form from Lesson 55. The whole block inside `map` becomes one `<TextField />`.

## Reusable lists with generics

In Lesson 40, you wrote a generic `List` component. The same idea works for tables, dropdowns and menus: `items`, `getKey` and `renderItem`. The component handles the layout, and the caller handles the content.

## When should you *not* make something reusable?

Two pieces of code that look similar today may develop in different directions. If you join them too early, you get one component with many options, such as `isAdmin`, `isCompact` and `hideFooter`.

**A practical rule:** write it once. Copy it the second time. When you need it the **third** time, you know what is really shared, and you can build a good component.

| Warning sign | What it means |
| --- | --- |
| Many boolean props | Several components are hidden in one |
| Props that only work together | Use a discriminated union (Lesson 37) |
| Nobody understands it without reading the code | It is too general |

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Forgetting `{...rest}` | `disabled` or `aria-label` silently does nothing |
| Passing your own props to the HTML element | Take them out before `...rest`. Otherwise React warns about unknown attributes. |
| Overwriting `className` | Join the classes, as in `Button` |
| Loading data inside a UI component | Send the data as props |

## Exercises

**Exercise 1 (coding).** Write `Badge` with children and `color` (`"green"`, `"red"` or `"gray"`, with a default). It must accept all props of a `<span>`.

**Exercise 2.** What is wrong with `<Card isProduct isUser hasBigTitle noFooter>`?

**Exercise 3 (coding).** Write a generic `Select<T>` component: `label`, `options`, `value`, `getLabel` and `onChange`.

## Solutions

**Exercise 1**

```tsx
// src/Badge.tsx
import type { ComponentProps } from "react";

type BadgeProps = ComponentProps<"span"> & {
  color?: "green" | "red" | "gray";
};

function Badge({ color = "gray", className = "", ...rest }: BadgeProps) {
  return <span className={`badge badge-${color} ${className}`} {...rest} />;
}

export default Badge;
```

`children` is part of `rest`, so it arrives automatically.

**Exercise 2.** The booleans hide several different components, and some combinations make no sense, such as `isProduct` together with `isUser`. Better: a simple `Card` with `children`, plus `ProductCard` and `UserCard`, which use it.

**Exercise 3**

```tsx
// src/Select.tsx
import { useId } from "react";

type SelectProps<T> = {
  label: string;
  options: readonly T[];
  value: T;
  getLabel: (option: T) => string;
  onChange: (option: T) => void;
};

function Select<T>({ label, options, value, getLabel, onChange }: SelectProps<T>) {
  const id = useId();

  return (
    <div>
      <label htmlFor={id}>{label}</label>{" "}
      <select
        id={id}
        value={options.indexOf(value)}
        onChange={(event) => onChange(options[Number(event.target.value)])}
      >
        {options.map((option, index) => (
          <option key={getLabel(option)} value={index}>
            {getLabel(option)}
          </option>
        ))}
      </select>
    </div>
  );
}

export default Select;
```

```tsx
// src/SelectDemo.tsx
import { useState } from "react";
import Select from "./Select";

const countries = [
  { code: "AM", name: "Armenia" },
  { code: "LB", name: "Lebanon" },
];

function SelectDemo() {
  const [country, setCountry] = useState(countries[0]);

  return (
    <div>
      <Select
        label="Country"
        options={countries}
        value={country}
        getLabel={(option) => option.name}
        onChange={setCountry}
      />
      <p>Code: {country.code}</p>
    </div>
  );
}

export default SelectDemo;
```

<LiveDemo name="l57-3/SelectDemo" />

HTML options can only contain text, so we use the position as the value and give the real object back to the caller.

## Chapter 5 review

**Key takeaways**

- State belongs to the closest common parent of all components that need it.
- Data goes down, and events go up.
- A new `key` resets a component.
- Reusable components accept the props of the HTML element they replace.
- Don't generalize too early.

**Terminology**

| Term | Meaning |
| --- | --- |
| Lifting state up | Moving state to a common parent |
| Single source of truth | One place for each piece of data |
| Prop drilling | Passing props through components that don't need them |
| `ComponentProps<"button">` | The type of all props of an element |

**Knowledge assessment**

1. Two siblings need the same state. Where do you put it?
2. How can a child change the state of its parent?
3. Why do we write `key={selected.id}` on an editor?
4. What does `...rest` do in `Button`?

::: details Show the answers
1. In their closest common parent.
2. It calls a function that the parent sends as a prop.
3. So that its state starts again for each object.
4. It passes all other HTML attributes to the real button.
:::
