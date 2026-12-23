# Lesson 129: React Hook Form with Zod, and errors from the server

Module 11, Chapter 1. The goal is to build a complete registration form. This lesson also reviews Chapter 1.

## Connecting both

```powershell
npm install @hookform/resolvers
```

A **resolver** is the bridge: RHF gives it the values, and it returns the errors.

```tsx
const form = useForm({
  resolver: zodResolver(signUpSchema),
  defaultValues: { ... },
});
```

Now all rules are in the schema, and the JSX contains only `register("email")`.

## The schema

```ts
// src/signUpSchema.ts
import { z } from "zod";

const passwordsSchema = z.object({
  password: z.string().min(8, "Please use at least 8 characters"),
  repeat: z.string().min(1, "Please repeat the password"),
});

export const signUpSchema = z
  .object({
    ...passwordsSchema.shape,
    email: z.email("Please enter an email address like name@mail.com"),
    birthYear: z
      .string()
      .trim()
      .min(1, "Please enter your year of birth")
      .transform(Number)
      .pipe(
        z
          .number("Please enter a year, for example 1995")
          .int("Please enter a whole year")
          .min(1900, "Please check the year")
          .max(new Date().getFullYear() - 16, "You must be 16 or older"),
      ),
    acceptsRules: z.literal(true, "Please accept the rules"),
  })
  .refine((values) => values.password === values.repeat, {
    error: "The passwords are different",
    path: ["repeat"],
    when: ({ value }) => passwordsSchema.safeParse(value).success,
  });

export type SignUpInput = z.input<typeof signUpSchema>;
export type SignUpValues = z.output<typeof signUpSchema>;
```

### Why `when`?

Zod runs `refine` only if all fields have the right type. As long as the box "I accept the rules" isn't checked, the two passwords would **never** be compared. The user would see this error only after correcting everything else.

`when` replaces this rule: compare as soon as **these two** fields are correct. `...passwordsSchema.shape` copies the fields of one schema into another, so nothing is written twice.

## The "server"

```ts
// src/signUp.ts
import type { SignUpValues } from "./signUpSchema";

export class ApiError extends Error {
  readonly fieldErrors: Record<string, string>;

  constructor(message: string, fieldErrors: Record<string, string> = {}) {
    super(message);
    this.fieldErrors = fieldErrors;
  }
}

/** Plays the server. In a real app, this is a POST request (Lesson 93). */
export async function signUp(values: SignUpValues): Promise<{ email: string; age: number }> {
  await new Promise((resolve) => setTimeout(resolve, 800));

  if (values.email === "anna@mail.com") {
    throw new ApiError("Please check your input", {
      email: "There is already an account with this email",
    });
  }
  if (values.email.startsWith("error")) throw new Error("Network problem");
  return { email: values.email, age: new Date().getFullYear() - values.birthYear };
}
```

## The form

```tsx
// src/SignUpForm.tsx
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import type { SubmitHandler } from "react-hook-form";
import { ApiError, signUp } from "./signUp";
import { signUpSchema } from "./signUpSchema";
import type { SignUpInput, SignUpValues } from "./signUpSchema";

function SignUpForm() {
  const [message, setMessage] = useState("");
  const {
    register,
    handleSubmit,
    setError,
    getValues,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm<SignUpInput, unknown, SignUpValues>({
    resolver: zodResolver(signUpSchema),
    mode: "onTouched",
    defaultValues: { email: "", birthYear: "", password: "", repeat: "" },
  });

  const onSubmit: SubmitHandler<SignUpValues> = async (values) => {
    try {
      const account = await signUp(values);
      setMessage(`Welcome, ${account.email}! You are about ${account.age} years old.`);
    } catch (error) {
      if (error instanceof ApiError && error.fieldErrors.email) {
        setError("email", { message: error.fieldErrors.email }, { shouldFocus: true });
      } else {
        setError("root", { message: "No connection. Your input is still here. Try again." });
      }
    }
  };

  if (message) return <p role="status">{message}</p>;

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <label>
        Email <input type="email" autoComplete="email" {...register("email")} />
      </label>
      <p className="error">{errors.email?.message}</p>

      <label>
        Year of birth <input inputMode="numeric" size={6} {...register("birthYear")} />
      </label>
      <p className="error">{errors.birthYear?.message}</p>

      <label>
        Password{" "}
        <input
          type="password"
          autoComplete="new-password"
          {...register("password", {
            onChange: () => {
              if (getValues("repeat") !== "") trigger("repeat");
            },
          })}
        />
      </label>
      <p className="error">{errors.password?.message}</p>

      <label>
        Repeat the password{" "}
        <input type="password" autoComplete="new-password" {...register("repeat")} />
      </label>
      <p className="error">{errors.repeat?.message}</p>

      <label>
        <input type="checkbox" {...register("acceptsRules")} /> I accept the rules
      </label>
      <p className="error">{errors.acceptsRules?.message}</p>

      <button disabled={isSubmitting}>
        {isSubmitting ? "Please wait..." : "Create account"}
      </button>
      {errors.root && <p role="alert">{errors.root.message}</p>}
    </form>
  );
}

export default SignUpForm;
```

<LiveDemo name="l129-1/SignUpForm" />

**Try these cases:**

1. Send the empty form.
2. The email `anna@mail.com`: the **server** knows that it is taken. The error appears at the field.
3. An email that starts with `error`: there is no connection. The message appears at the bottom, and nothing is lost.

**The new parts:**

| Code | Meaning |
| --- | --- |
| `useForm<SignUpInput, unknown, SignUpValues>` | The fields have the input type, and `onSubmit` gets the output type |
| `setError("email", { message })` | An error from outside, for one field |
| `setError("root", { message })` | An error for the whole form |
| `shouldFocus: true` | Put the cursor into this field |
| `trigger("repeat")` | Check another field too, because its error depends on this one |

`birthYear` is text in the form, and a **number** in `onSubmit`. TypeScript knows both.

Do you always need the three types? No. If you give only `resolver` and `defaultValues` to `useForm`, it finds the types by itself. Write them if your schema changes values, so that the code is easy to understand.

`acceptsRules` has no default value here. The type allows only `true`, and at the beginning the box isn't checked.

RHF also has a short form for the last one: `register("password", { deps: "repeat" })`. But it always checks `repeat`, so the user would read "Please repeat the password" before they had a chance to do it. So we first look if something is there.

Errors of `root` disappear automatically at the next attempt.

## One schema for browser and server

If your server is written in TypeScript, both can use the **same file**. With Spring Boot, you write the rules a second time in Java. In both cases: **the check in the browser is for comfort, and the check on the server is for security** (Lesson 88). Anyone can send a request without your form.

## With TanStack Query

```tsx
const signUpMutation = useMutation({ mutationFn: signUp });

const onSubmit: SubmitHandler<SignUpValues> = async (values) => {
  try {
    await signUpMutation.mutateAsync(values);
  } catch (error) {
    // setError as above
  }
};
```

`mutateAsync` returns a promise, so `isSubmitting` works. This is one of the few cases where it is better than `mutate` (Lesson 98).

## Good messages

| Bad | Good |
| --- | --- |
| Invalid input | Please enter a year, for example 1995 |
| Password doesn't meet the requirements | Please use at least 8 characters |
| Error 409 | There is already an account with this email |

**About passwords:** a long password is safer than a short one with special characters. The current advice of security experts is: at least 8 characters, better 12 or more, no strange rules, and allow pasting. So password managers work.

**About privacy:** "There is already an account" tells a stranger who uses your app. For a shop, this is usually acceptable. For a medical app, write "We have sent you an email" in both cases.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Rules in `register` **and** a resolver | With a resolver, the rules in `register` are ignored |
| The error of `refine` never appears | `path` is missing |
| `handleSubmit` does nothing | There is an error at a field that isn't on the page. Look at `errors` in the console |
| `setError` before sending | It is removed by the next check. Use it only after an answer of the server |

For the third one, `handleSubmit` has a second function: `handleSubmit(onSubmit, (errors) => console.log(errors))`.

## Exercises

**Exercise 1.** Add the field `username`: 3 to 20 characters, only small letters and digits.

**Exercise 2.** The server returns `{ email: "...", password: "..." }` as errors for several fields. Write a loop that shows them all, with correct types.

**Exercise 3.** Remove the `onChange` of the password from the form. Then enter two different passwords, send the form, and correct the **first** field. What do you see, and why?

## Solutions

**Exercise 1.** `username: z.string().regex(/^[a-z0-9]{3,20}$/, "3 to 20 small letters or digits")`

**Exercise 2.** The keys from the server are only text. So check them against the fields that really exist:

```tsx
const fields = ["email", "birthYear", "password", "repeat"] as const;

for (const field of fields) {
  const text = error.fieldErrors[field];
  if (text) setError(field, { message: text });
}
```

**Exercise 3.** The error "The passwords are different" stays, although both are equal now. While typing, only the error of the field that has changed is updated. `trigger("repeat")` checks the other field too.

## Chapter 1 review

**Key takeaways**

- React Hook Form keeps the values in the fields, so typing causes no renders.
- A Zod schema is a check and a type at the same time.
- A schema can change data. Then the input type and the output type are different.
- Errors from the server belong next to the field, with `setError`.

**Terminology**

| Term | Meaning |
| --- | --- |
| Register | Connect an input with the form |
| Schema | A description of data that can check it |
| Resolver | The bridge between the form and a schema library |
| Input and output type | Data before and after the schema has changed it |
| Dirty | The user has changed something |

**Knowledge assessment**

1. Why doesn't the form render with each letter?
2. Which schema makes a text field required?
3. What does `safeParse` return?
4. How do you show "This email is taken" at the right place?

::: details Show the answers
1. The fields are uncontrolled. RHF reads them with a `ref`.
2. `z.string().min(1, "...")`, better with `trim()` before it.
3. Either `{ success: true, data }` or `{ success: false, error }`.
4. `setError("email", { message: "..." })` after the answer of the server.
:::
