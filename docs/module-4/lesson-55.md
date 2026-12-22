# Lesson 55: Forms and validation

Module 4, Chapter 4. The goal is to build a complete form with helpful error messages. This lesson also reviews Chapter 4.

## What makes a form good?

1. It checks the data **before** sending it.
2. It says exactly what is wrong, next to the field.
3. It doesn't show errors before the user has had a chance to type.
4. It can't be sent twice by accident.
5. It works with the keyboard and with screen readers.

**An important warning:** validation in the browser is for comfort, not for security. Anyone can skip it. The server must always check the data again.

## Step 1: use what the browser offers

HTML already has simple checks:

```tsx
<input name="email" type="email" required />
<input name="age" type="number" min={18} max={120} required />
<input name="code" pattern="[A-Z]{3}" title="Three capital letters" />
```

The browser stops the form and shows a message. This is enough for small forms, but you can't control the design or write complex rules.

## Step 2: your own validation

First we separate the rules from the component. A pure function is easy to read and to test:

```ts
// src/validateSignUp.ts
export type SignUpValues = {
  name: string;
  email: string;
  password: string;
};

export type SignUpErrors = Partial<Record<keyof SignUpValues, string>>;

export function validateSignUp(values: SignUpValues): SignUpErrors {
  const errors: SignUpErrors = {};

  if (values.name.trim() === "") {
    errors.name = "Please enter your name";
  }

  if (!values.email.includes("@")) {
    errors.email = "Please enter an email address with @";
  }

  if (values.password.length < 8) {
    errors.password = "The password needs at least 8 characters";
  }

  return errors;
}
```

- `keyof SignUpValues` is `"name" | "email" | "password"`.
- `Record<..., string>` gives each field an error text, and `Partial` makes all of them optional.
- An empty object means that everything is correct.

Why such a simple email check? A perfect rule for email addresses is extremely complicated, and strict rules often reject real addresses. The only real proof is to send an email.

## Step 3: the form

```tsx
// src/SignUpForm.tsx
import { useState } from "react";
import type { ChangeEvent, FocusEvent, SubmitEvent } from "react";
import { validateSignUp } from "./validateSignUp";
import type { SignUpValues } from "./validateSignUp";

type Touched = Partial<Record<keyof SignUpValues, boolean>>;

const emptyValues: SignUpValues = { name: "", email: "", password: "" };

const fields = [
  { name: "name", label: "Name", type: "text" },
  { name: "email", label: "Email", type: "email" },
  { name: "password", label: "Password", type: "password" },
] as const;

// Imitates a slow server
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function SignUpForm() {
  const [values, setValues] = useState(emptyValues);
  const [touched, setTouched] = useState<Touched>({});
  const [status, setStatus] = useState<"editing" | "sending" | "done">("editing");

  const errors = validateSignUp(values);
  const hasErrors = Object.keys(errors).length > 0;

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    setValues({ ...values, [event.target.name]: event.target.value });
  }

  function handleBlur(event: FocusEvent<HTMLInputElement>) {
    setTouched({ ...touched, [event.target.name]: true });
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setTouched({ name: true, email: true, password: true });
    if (hasErrors) return;

    setStatus("sending");
    await wait(1000);
    setStatus("done");
  }

  if (status === "done") {
    return <p role="status">Welcome, {values.name}! Your account is ready.</p>;
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="card">
      {fields.map((field) => {
        const error = touched[field.name] ? errors[field.name] : undefined;

        return (
          <div key={field.name}>
            <label htmlFor={field.name}>{field.label}</label>
            <br />
            <input
              id={field.name}
              name={field.name}
              type={field.type}
              value={values[field.name]}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={error !== undefined}
              aria-describedby={`${field.name}-error`}
            />
            <p id={`${field.name}-error`} className="error">
              {error}
            </p>
          </div>
        );
      })}
      <button type="submit" disabled={status === "sending"}>
        {status === "sending" ? "Creating..." : "Create account"}
      </button>
    </form>
  );
}

export default SignUpForm;
```

<LiveDemo name="l55-1/SignUpForm" />

Try to send the empty form, then correct one field after another. This demo sends nothing anywhere, but don't use a real password.

## How it works

**1. The errors are calculated, not stored.** `validateSignUp(values)` runs in every render, so the messages are always correct.

**2. `touched` remembers which fields the user has left.** `onBlur` runs when a field loses the focus. We show an error only for touched fields, so nobody sees red text in an empty form. On submit, we mark all fields as touched.

**3. One handler for all fields.** `[event.target.name]` uses the `name` of the input as the key. This works because each `name` matches a property of `values`.

::: warning A gap in the types
`event.target.name` has the type `string`, so TypeScript doesn't check it here. If you write a wrong `name`, there is no error. Because our names come from the `fields` list, which is also used in `values[field.name]`, a typo would be found there.
:::

**4. `status` prevents double sending.** The button is disabled while the request runs.

**5. `noValidate`** switches off the browser's own messages, because we show ours.

**6. Accessibility:**

| Code | Purpose |
| --- | --- |
| `<label htmlFor="email">` | A click on the text selects the field, and screen readers read it aloud |
| `aria-invalid` | Tells screen readers that the value is wrong |
| `aria-describedby` | Connects the error text to the field |
| `role="status"` | Announces the success message |

## When should you validate?

| Moment | Effect |
| --- | --- |
| While typing, from the first key | Annoying: "Invalid email" after one letter |
| When the user leaves the field | A good balance |
| Only on submit | Simple, but the user learns about problems late |

We combine the second with updating while typing: after the first visit, the error disappears as soon as the value is correct.

## Is this too much code?

For one form, it is fine, and now you understand what is needed. For ten forms, you will want a library. Module 11 builds the same form with **React Hook Form** and **Zod** in about half the code. You will understand those libraries much better because you have done it by hand.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| The page reloads on submit | `event.preventDefault()` |
| `onClick` on the button instead of `onSubmit` | Then Enter may not work, and the browser's checks are skipped |
| Storing errors in state and forgetting to update them | Calculate them |
| A placeholder instead of a label | The text disappears while typing. Always use a label. |
| `<button>` inside a form sends it by accident | Add `type="button"` to buttons that shouldn't submit |

## Exercises

**Exercise 1 (coding).** Add a rule to `validateSignUp`: the password must contain a digit.

**Exercise 2 (coding).** Add a field "Repeat password" and check that both are the same.

**Exercise 3.** A user presses "Create account" twice very quickly. What prevents two accounts, and is it enough?

## Solutions

**Exercise 1**

```ts
if (values.password.length < 8) {
  errors.password = "The password needs at least 8 characters";
} else if (!/\d/.test(values.password)) {
  errors.password = "The password needs at least one digit";
}
```

`/\d/` is a **regular expression**, a search pattern for text. `\d` means "any digit", and `.test(...)` checks whether the text contains one.

**Exercise 2.** Add `repeatPassword: string` to `SignUpValues`. TypeScript now shows you the places that need a change, such as `emptyValues`. Add the field to `fields`, add `repeatPassword: true` in `handleSubmit`, and add this rule:

```ts
if (values.repeatPassword !== values.password) {
  errors.repeatPassword = "The passwords are different";
}
```

**Exercise 3.** The button is disabled after the first click. It isn't a full guarantee, because a request could be repeated by the network or by another program. The server must also refuse a second account with the same email.

## Chapter 4 review

**Key takeaways**

- Controlled inputs keep their value in state. Uncontrolled inputs keep it in the DOM.
- Values from inputs are text. Checkboxes use `checked`.
- Calculate errors from the values. Remember only which fields were touched.
- Browser validation helps the user, and server validation protects the system.

**Terminology**

| Term | Meaning |
| --- | --- |
| Controlled input | `value` comes from state |
| Uncontrolled input | The browser keeps the value |
| `FormData` | An object with all values of a form |
| Blur | A field loses the focus |
| Touched | The user has visited the field |

**Knowledge assessment**

1. What type is the value of `<input type="number">`?
2. Which prop does a checkbox use instead of `value`?
3. Why do we use `onSubmit` and not `onClick`?
4. Is validation in React enough for security?

::: details Show the answers
1. Text.
2. `checked`.
3. It also works with Enter, and it belongs to the whole form.
4. No. The server must check everything again.
:::
