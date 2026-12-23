# Lesson 127: React Hook Form, the first form

Module 11, Chapter 1. The goal is to write a form with less code and fewer renders.

## What problem does it solve?

In Project 3, you wrote the checkout by hand. For five fields you needed: reading the values, checking them, a state for the errors, the focus on the first error, and the text "Sending...". Every form of every app needs the same.

**React Hook Form** (RHF) does this work. It is the most popular library for forms in React.

```powershell
npm install react-hook-form
```

This course uses version 7. Version 8 is in preparation. Where something will change, the lessons say so.

## The first form

```tsx
// src/ContactForm.tsx
import { useState } from "react";
import { useForm } from "react-hook-form";

type ContactValues = {
  name: string;
  email: string;
  message: string;
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function ContactForm() {
  const [sent, setSent] = useState<ContactValues | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactValues>({
    defaultValues: { name: "", email: "", message: "" },
  });

  async function onSubmit(values: ContactValues) {
    await wait(800); // here you would send the values to a server
    setSent(values);
    reset();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <label>
        Name <input {...register("name", { required: "Please enter your name" })} />
      </label>
      <p className="error">{errors.name?.message}</p>

      <label>
        Email{" "}
        <input
          type="email"
          {...register("email", {
            required: "Please enter your email",
            pattern: { value: /^\S+@\S+\.\S+$/, message: "This is not an email address" },
          })}
        />
      </label>
      <p className="error">{errors.email?.message}</p>

      <label>
        Message{" "}
        <textarea
          {...register("message", {
            required: "Please write a message",
            minLength: { value: 10, message: "Please write at least 10 characters" },
          })}
        />
      </label>
      <p className="error">{errors.message?.message}</p>

      <button disabled={isSubmitting}>{isSubmitting ? "Sending..." : "Send"}</button>
      {sent && <p role="status">Thank you, {sent.name}! We will write to {sent.email}.</p>}
    </form>
  );
}

export default ContactForm;
```

<LiveDemo name="l127-1/ContactForm" />

Press "Send" with empty fields: the focus moves to the first error by itself. Then start to write. The error disappears as soon as the text is correct.

**Line by line:**

1. `useForm<ContactValues>` creates the form. The type describes all fields.
2. `register("name", rules)` returns an object with `name`, `ref`, `onChange` and `onBlur`. The three dots `{...}` give them to the input (Lesson 21).
3. `handleSubmit(onSubmit)` returns the event handler. It prevents the reload, checks all fields, and calls your function **only if everything is correct**.
4. `errors.name?.message` is the text of the error, or `undefined`.
5. `isSubmitting` is `true` until the promise of `onSubmit` has finished. So a double click is impossible.
6. `reset()` sets everything back to `defaultValues`.

There is no `useState` for the fields, and no `event.preventDefault()`.

### TypeScript helps

`register("nmae")` is an error, because this field doesn't exist. And `onSubmit` receives an object of the correct type.

## Why is it fast?

The fields are **uncontrolled** (Lesson 54). The browser keeps the text, and RHF reads it through the `ref`.

| | Controlled with `useState` | React Hook Form |
| --- | --- | --- |
| Each letter | The whole form renders | Nothing renders |
| An error appears or disappears | The whole form renders | The component that reads `errors` renders |
| Code per field | State, value, onChange | One line |

For three fields, you don't notice the difference. For a form with 80 fields, you do.

RHF only renders for the parts of `formState` that you **read**. If you never use `isDirty`, a change of it causes no render. That is why you should take the values out directly, as above.

## Rules

| Rule | Example |
| --- | --- |
| `required` | `required: "Please enter a name"` |
| `minLength`, `maxLength` | `{ value: 10, message: "..." }` |
| `min`, `max` | For numbers |
| `pattern` | A regular expression |
| `validate` | Your own function |

```tsx
register("username", {
  validate: (value) => value !== "admin" || "This name is not allowed",
});
```

`validate` returns `true` if everything is fine, or the text of the error. It may be `async`.

For larger forms, rules in the JSX become hard to read. Then you use a schema (Lessons 128 and 129).

## When does it check?

```tsx
useForm({ mode: "onTouched" });
```

| `mode` | First check | Feels like |
| --- | --- | --- |
| `"onSubmit"` (default) | When sending | Calm |
| `"onTouched"` | When leaving a field, then with each letter | Good for long forms |
| `"onBlur"` | When leaving a field | |
| `"onChange"` | With each letter | Annoying: "This is not an email" after the first letter |

After a first unsuccessful sending, each field is checked again with every letter, so the user sees immediately that it is correct now.

## Numbers and dates

An input always gives text. With `valueAsNumber`, you get a number:

```tsx
<input type="number" {...register("age", { valueAsNumber: true, min: 18 })} />
```

An empty field gives `NaN`, so also use `required`. For a price or an age, this is fine. **Don't use `type="number"` for things that only look like numbers**, such as a phone number, a postal code or a card number. `0123` would become `123`.

## Useful functions

```tsx
const { setValue, getValues, setFocus, formState } = useForm<ContactValues>();

setValue("name", "Anna");                         // change a field from code
getValues("email");                               // read once, in an event handler
setFocus("message");                              // put the cursor there
formState.isDirty;                                // has the user changed anything?
```

## Data that comes later

If you edit an existing user, the data must be loaded first. The simplest solution: show the form only when the data is there.

```tsx
function EditPage() {
  const { data: user } = useQuery(userQuery);
  if (!user) return <p>Loading...</p>;
  return <UserForm key={user.id} user={user} />;
}

function UserForm({ user }: { user: User }) {
  const form = useForm<UserValues>({ defaultValues: { name: user.name, email: user.email } });
  // ...
}
```

There is also the option `values`, which updates the form when the data changes. It overwrites what the user has typed, unless you add `resetOptions: { keepDirtyValues: true }`.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| No `defaultValues` | Give one for each field, `""` for text. Otherwise `isDirty` and `reset` are not reliable |
| `value={...}` together with `register` | Only `register`. The start value belongs into `defaultValues` |
| `onSubmit={onSubmit}` | `onSubmit={handleSubmit(onSubmit)}` |
| `<form>` without `noValidate` | The browser shows its own messages, and yours never appear |
| `{...register("name")} onChange={...}` | Your `onChange` replaces the one of RHF. Use `register("name", { onChange: ... })` |

## Exercises

**Exercise 1.** Add a field `phone`. It is optional, but if it is filled in, it needs at least 6 characters.

**Exercise 2.** Why does this form reload the page?

```tsx
const { register } = useForm();
return (
  <form>
    <input {...register("q")} />
    <button>Search</button>
  </form>
);
```

**Exercise 3.** The button "Save" should be enabled only if the user has changed something.

## Solutions

**Exercise 1.** `register("phone", { minLength: { value: 6, message: "This number is too short" } })`. Rules other than `required` are not checked for an empty field. The type needs `phone: string`.

**Exercise 2.** `onSubmit={handleSubmit(...)}` is missing, so the browser sends the form in the old way.

**Exercise 3.**

```tsx
const { formState: { isDirty, isSubmitting } } = useForm({ defaultValues });
<button disabled={!isDirty || isSubmitting}>Save</button>
```
