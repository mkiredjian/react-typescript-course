# Lesson 130: Reusable fields and special inputs

Module 11, Chapter 2. The goal is to write each kind of field once, and to connect components that are not normal inputs.

## The problem

Each field in Lesson 129 had the same six lines: label, input, error. And something is still missing: `aria-invalid` and `aria-describedby`, so that a screen reader connects the error with the field (Lesson 121). With twenty fields, you would forget it at least once.

## A field for normal inputs

`register` returns an object with `name`, `ref`, `onChange` and `onBlur`. A component can pass it on:

```tsx
// src/TextField.tsx
import { useId } from "react";
import type { ComponentProps } from "react";

type Props = ComponentProps<"input"> & { label: string; error?: string };

function TextField({ label, error, ...rest }: Props) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div>
      <label htmlFor={id}>{label}</label>{" "}
      <input
        id={id}
        aria-invalid={error !== undefined}
        aria-describedby={error ? errorId : undefined}
        {...rest}
      />
      <p className="error" id={errorId}>
        {error}
      </p>
    </div>
  );
}

export default TextField;
```

```tsx
<TextField label="Email" type="email" error={errors.email?.message} {...register("email")} />
```

This component knows **nothing** about React Hook Form. So it also works in a form without the library. In React 19, `ref` is a normal prop, and `...rest` passes it on. In older code, you see `forwardRef` for this.

## Components without an input: `Controller`

Some components have no `<input>` that RHF could read: stars, a slider of a library, a date picker. They have `value` and `onChange`. `useController` connects them:

```tsx
// src/StarRating.tsx
type Props = {
  label: string;
  value: number;
  onChange: (value: number) => void;
  error?: string;
  ref?: React.Ref<HTMLButtonElement>;
};

function StarRating({ label, value, onChange, error, ref }: Props) {
  return (
    <div role="group" aria-label={label}>
      {label}{" "}
      {[1, 2, 3, 4, 5].map((stars) => (
        <button
          key={stars}
          ref={stars === 1 ? ref : undefined}
          type="button"
          aria-label={`${stars} ${stars === 1 ? "star" : "stars"}`}
          aria-pressed={stars === value}
          onClick={() => onChange(stars)}
        >
          {stars <= value ? "★" : "☆"}
        </button>
      ))}
      <p className="error">{error}</p>
    </div>
  );
}

export default StarRating;
```

`StarRating` is a normal controlled component. The connection is made in the form:

```tsx
<Controller
  name="stars"
  control={control}
  render={({ field, fieldState }) => (
    <StarRating
      label="Rating"
      value={field.value}
      onChange={field.onChange}
      ref={field.ref}
      error={fieldState.error?.message}
    />
  )}
/>
```

- `control` comes from `useForm`. It is the connection to the form.
- `field` contains `value`, `onChange`, `onBlur`, `ref` and `name`.
- `field.ref` is needed for the focus. If the stars are missing, the focus can go to the first one.

`Controller` renders again when **its** value changes, but the rest of the form doesn't.

## Checkbox groups, radio buttons and lists

These work with `register`. Several checkboxes with the same name give an **array**:

```tsx
// src/ReviewForm.tsx
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import type { FieldErrors } from "react-hook-form";
import { z } from "zod";
import StarRating from "./StarRating";
import TextField from "./TextField";

const topics = ["Quality", "Price", "Delivery"] as const;

const reviewSchema = z.object({
  title: z.string().trim().min(3, "Please write a short title"),
  stars: z.number().min(1, "Please choose 1 to 5 stars"),
  topics: z.array(z.enum(topics)).min(1, "Please choose at least one topic"),
  wouldBuyAgain: z.enum(["yes", "no"], "Please choose an answer"),
  usedFor: z.string().min(1, "Please choose"),
});

const fieldNames = reviewSchema.keyof().options; // ["title", "stars", ...]

function ReviewForm() {
  const [result, setResult] = useState("");
  const {
    register,
    control,
    handleSubmit,
    setFocus,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(reviewSchema),
    shouldFocusError: false,
    defaultValues: { title: "", stars: 0, topics: [], usedFor: "" },
  });

  function focusFirstError(found: FieldErrors) {
    const first = fieldNames.find((name) => found[name]);
    if (first) setFocus(first);
  }

  return (
    <form
      onSubmit={handleSubmit((values) => setResult(JSON.stringify(values)), focusFirstError)}
      noValidate
    >
      <TextField label="Title" error={errors.title?.message} {...register("title")} />

      <Controller
        name="stars"
        control={control}
        render={({ field, fieldState }) => (
          <StarRating
            label="Rating"
            value={field.value}
            onChange={field.onChange}
            ref={field.ref}
            error={fieldState.error?.message}
          />
        )}
      />

      <fieldset>
        <legend>What is your review about?</legend>
        {topics.map((topic) => (
          <label key={topic}>
            <input type="checkbox" value={topic} {...register("topics")} /> {topic}{" "}
          </label>
        ))}
        <p className="error">{errors.topics?.message}</p>
      </fieldset>

      <fieldset>
        <legend>Would you buy it again?</legend>
        <label>
          <input type="radio" value="yes" {...register("wouldBuyAgain")} /> Yes
        </label>{" "}
        <label>
          <input type="radio" value="no" {...register("wouldBuyAgain")} /> No
        </label>
        <p className="error">{errors.wouldBuyAgain?.message}</p>
      </fieldset>

      <label>
        Used for{" "}
        <select {...register("usedFor")}>
          <option value="">Please choose</option>
          <option>Home</option>
          <option>Office</option>
        </select>
      </label>
      <p className="error">{errors.usedFor?.message}</p>

      <button>Send the review</button>
      {result && (
        <p role="status">
          <code>{result}</code>
        </p>
      )}
    </form>
  );
}

export default ReviewForm;
```

<LiveDemo name="l130-1/ReviewForm" />

**What to notice:**

| Field | Value |
| --- | --- |
| One checkbox | `true` or `false` |
| Several checkboxes with one name and an array as the default | `["Quality", "Price"]` |
| Radio buttons with one name | The `value` of the chosen one |
| `<select>` | The text of `value`, or the text of the option |

**Why `focusFirstError`?** Normally, RHF focuses the first field with an error in the order in which the fields were **registered**. A `Controller` registers later than the inputs around it. So with a missing rating and a missing topic, the focus would jump to the topics. We turn this off with `shouldFocusError: false` and use the order of the schema. In a form with only normal inputs, you don't need this.

A group of options belongs into a `<fieldset>` with a `<legend>`. Otherwise a screen reader says only "Yes, radio button", and nobody knows the question.

## Libraries like Material UI

Many of their components accept `register` directly. For the others, use `Controller`:

```tsx
<TextField
  label="Email"
  error={!!errors.email}
  helperText={errors.email?.message}
  {...register("email")}
/>

<Controller
  name="newsletter"
  control={control}
  render={({ field }) => (
    <Switch checked={field.value} onChange={(_, checked) => field.onChange(checked)} />
  )}
/>
```

**How do you know which one?** If the component contains a real `<input>` and passes `ref` to it, use `register`. If it has its own idea of `value` and `onChange`, use `Controller`.

## Large forms: `FormProvider`

If the form consists of many components, you don't want to pass `register` and `errors` through all of them. `FormProvider` is a context for the form:

```tsx
// src/AddressFields.tsx
import { useFormContext } from "react-hook-form";
import TextField from "./TextField";

export type AddressValues = { address: { street: string; city: string } };

function AddressFields() {
  const {
    register,
    formState: { errors },
  } = useFormContext<AddressValues>();

  return (
    <fieldset>
      <legend>Address</legend>
      <TextField
        label="Street"
        error={errors.address?.street?.message}
        {...register("address.street")}
      />
      <TextField
        label="City"
        error={errors.address?.city?.message}
        {...register("address.city")}
      />
    </fieldset>
  );
}

export default AddressFields;
```

```tsx
const form = useForm<OrderValues>({ ... });

<FormProvider {...form}>
  <form onSubmit={form.handleSubmit(onSubmit)}>
    <AddressFields />
  </form>
</FormProvider>;
```

- `"address.street"` is the path to a field inside an object. TypeScript knows all valid paths.
- `useFormContext<AddressValues>()` is a promise from you: "this component is used in a form with an address". It can't be checked.

Use this for parts that are really separate, such as the steps of Lesson 133. In a small form, normal props are clearer.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `Controller` for a normal `<input>` | `register` is simpler and faster |
| `register` **and** `Controller` for the same field | Only one |
| No default value for a `Controller` | React warns about "changing an uncontrolled input to be controlled" |
| `field.ref` is forgotten | The focus doesn't work after an error |
| Only one checkbox is registered as an array | Give `[]` as the default value |

## Exercises

**Exercise 1.** `register` or `Controller`? (a) `<textarea>`. (b) A color picker with `color` and `onColorChange`. (c) `<input type="range">`. (d) A rich text editor.

**Exercise 2.** Write a `SelectField` with a label, options and an error, in the style of `TextField`.

**Exercise 3.** Connect this component with a form: `<ColorPicker color={string} onColorChange={(color: string) => void} />`.

## Solutions

**Exercise 1.** (a) `register`. (b) `Controller`. (c) `register`, with `valueAsNumber`. (d) `Controller`.

**Exercise 2.**

```tsx
type Props = ComponentProps<"select"> & {
  label: string;
  error?: string;
  options: readonly string[];
};

function SelectField({ label, error, options, ...rest }: Props) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id}>{label}</label>{" "}
      <select
        id={id}
        aria-invalid={error !== undefined}
        aria-describedby={`${id}-error`}
        {...rest}
      >
        <option value="">Please choose</option>
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
      <p className="error" id={`${id}-error`}>
        {error}
      </p>
    </div>
  );
}
```

**Exercise 3.**

```tsx
<Controller
  name="color"
  control={control}
  render={({ field }) => (
    <ColorPicker color={field.value} onColorChange={field.onChange} />
  )}
/>
```
