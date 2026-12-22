# Lesson 54: Controlled and uncontrolled inputs

Module 4, Chapter 4. The goal is to read values from every kind of form field, and to choose between two techniques.

## Who owns the value?

An HTML input remembers its own text. React components also have a memory: state. So there are two possibilities:

| | Controlled | Uncontrolled |
| --- | --- | --- |
| Who stores the text? | React state | The input itself (the DOM) |
| How do you set it? | `value` + `onChange` | `defaultValue` |
| When can you read it? | At any time | When you ask, usually on submit |

## Controlled inputs

```tsx
// src/SearchBox.tsx
import { useState } from "react";

const products = ["Laptop", "Laptop bag", "Mouse", "Desk"];

function SearchBox() {
  const [search, setSearch] = useState("");

  const results = products.filter((name) =>
    name.toLowerCase().includes(search.trim().toLowerCase()),
  );

  return (
    <div>
      <label>
        Search{" "}
        <input value={search} onChange={(event) => setSearch(event.target.value)} />
      </label>
      <button onClick={() => setSearch("")}>Clear</button>
      <p>{results.length} results</p>
      <ul>
        {results.map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ul>
    </div>
  );
}

export default SearchBox;
```

<LiveDemo name="l54-1/SearchBox" />

**The circle of a controlled input:**

1. The user presses a key.
2. `onChange` calls `setSearch` with the new text.
3. React renders again.
4. The input shows `value={search}`.

Because React knows the text at every moment, you can filter while the user types, clear the field with a button, or change the text.

**If you write `value` without `onChange`**, the field can't be changed. React warns you in the console.

## Every kind of field

| Field | Value prop | What you read | Type |
| --- | --- | --- | --- |
| Text, email, password | `value` | `event.target.value` | text |
| Number | `value` | `event.target.value` | **text!** |
| Textarea | `value` | `event.target.value` | text |
| Select | `value` | `event.target.value` | text |
| Checkbox | `checked` | `event.target.checked` | boolean |
| Radio button | `checked` | `event.target.value` | text |

```tsx
// src/OrderForm.tsx
import { useState } from "react";

const COUNTRIES = ["Armenia", "Lebanon", "France"] as const;

function OrderForm() {
  const [note, setNote] = useState("");
  const [country, setCountry] = useState<string>(COUNTRIES[0]);
  const [quantity, setQuantity] = useState("1");
  const [isGift, setIsGift] = useState(false);
  const [delivery, setDelivery] = useState("standard");

  return (
    <div className="card">
      <p>
        <label>
          Note{" "}
          <textarea value={note} onChange={(event) => setNote(event.target.value)} />
        </label>
      </p>
      <p>
        <label>
          Country{" "}
          <select value={country} onChange={(event) => setCountry(event.target.value)}>
            {COUNTRIES.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </p>
      <p>
        <label>
          Quantity{" "}
          <input
            type="number"
            min={1}
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
          />
        </label>
      </p>
      <p>
        <label>
          <input
            type="checkbox"
            checked={isGift}
            onChange={(event) => setIsGift(event.target.checked)}
          />{" "}
          This is a gift
        </label>
      </p>
      <fieldset>
        <legend>Delivery</legend>
        {["standard", "express"].map((option) => (
          <label key={option}>
            <input
              type="radio"
              name="delivery"
              value={option}
              checked={delivery === option}
              onChange={(event) => setDelivery(event.target.value)}
            />{" "}
            {option}{" "}
          </label>
        ))}
      </fieldset>
      <p>
        {Number(quantity)} × to {country}, {delivery}
        {isGift && ", gift"}
        {note && `, note: ${note}`}
      </p>
    </div>
  );
}

export default OrderForm;
```

<LiveDemo name="l54-2/OrderForm" />

**Why is `quantity` text?** The user must be able to empty the field while typing. If you store a number, an empty field becomes `Number("")`, which is 0, and a zero appears that nobody typed. Store the text, and convert it when you calculate.

In React, a textarea and a select use `value`, just like an input. This is different from HTML.

## Uncontrolled inputs

Here the browser keeps the text, and you read everything when the form is sent:

```tsx
// src/ContactForm.tsx
import { useState } from "react";
import type { SubmitEvent } from "react";

function ContactForm() {
  const [message, setMessage] = useState("");

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email"));
    const topic = String(formData.get("topic"));

    setMessage(`We will write to ${email} about "${topic}".`);
  }

  return (
    <form onSubmit={handleSubmit}>
      <p>
        <label>
          Email <input name="email" type="email" required />
        </label>
      </p>
      <p>
        <label>
          Topic <input name="topic" defaultValue="A question" />
        </label>
      </p>
      <button type="submit">Send</button>
      <p>{message}</p>
    </form>
  );
}

export default ContactForm;
```

<LiveDemo name="l54-3/ContactForm" />

- **`name` is required.** `FormData` finds the values by name.
- `defaultValue` sets only the first text. After that, the browser is responsible.
- `formData.get(...)` can return a text, a file or `null`, so we convert it with `String(...)`.
- The component doesn't render on every key press.

### React 19: the `action` prop

In React 19, a form can receive a function directly:

```tsx
<form
  action={(formData) => {
    console.log(formData.get("email"));
  }}
>
```

You don't need `preventDefault`. After a successful submit, React **empties the uncontrolled fields**. That is useful for a comment box, but surprising when you want to keep the text. We use `onSubmit` in this module, because it is the most common form and works in all React versions.

## Which one should you choose?

| Situation | Choose |
| --- | --- |
| React while typing: search, live preview, character counter | Controlled |
| Fields that depend on each other | Controlled |
| A simple form that you read only on submit | Uncontrolled is fine |
| File inputs | Always uncontrolled |
| A large form in a real project | React Hook Form (Module 11), which uses uncontrolled inputs |

## Common mistakes

| Mistake | Fix |
| --- | --- |
| "A component is changing an uncontrolled input to be controlled" | The value was `undefined` or `null` at first. Start with `""`, or write `value={name ?? ""}`. |
| `event.target.value` for a checkbox | Use `event.target.checked` |
| `value` and `defaultValue` together | Choose one |
| `FormData` returns `null` | The field has no `name` |

## Exercises

**Exercise 1 (coding).** Write a textarea with a limit of 20 characters. Show how many are left, and don't accept more.

**Exercise 2 (coding).** Write a converter: the user types a temperature in Celsius and sees Fahrenheit. Handle an empty field.

**Exercise 3.** Why does this field not react to typing? `<input value={name} />`

## Solutions

**Exercise 1**

```tsx
// src/LimitedText.tsx
import { useState } from "react";

const MAX = 20;

function LimitedText() {
  const [text, setText] = useState("");

  return (
    <div>
      <label>
        Message{" "}
        <textarea
          value={text}
          onChange={(event) => setText(event.target.value.slice(0, MAX))}
        />
      </label>
      <p>{MAX - text.length} characters left</p>
    </div>
  );
}

export default LimitedText;
```

`slice` shows the power of controlled inputs: we change the text before it is stored.

**Exercise 2**

```tsx
// src/TemperatureConverter.tsx
import { useState } from "react";

function TemperatureConverter() {
  const [celsius, setCelsius] = useState("");
  const fahrenheit = (Number(celsius) * 9) / 5 + 32;

  return (
    <div>
      <label>
        Celsius{" "}
        <input
          type="number"
          value={celsius}
          onChange={(event) => setCelsius(event.target.value)}
        />
      </label>
      <p>{celsius === "" ? "Type a temperature" : `${fahrenheit.toFixed(1)} °F`}</p>
    </div>
  );
}

export default TemperatureConverter;
```

<LiveDemo name="l54-4/TemperatureConverter" />

**Exercise 3.** `value` says "always show `name`", but nothing changes `name`. Add `onChange`, or use `defaultValue`.
