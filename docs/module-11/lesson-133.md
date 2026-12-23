# Lesson 133: Mini-project, a job application in several steps

Module 11, Chapter 3. The goal is to build a long form that is easy to fill in, and that never loses anything.

<LiveDemo name="l133-1/ApplicationForm" />

Fill in the first step, then **reload this page**. Your text is still there.

## 1. Requirements

1. Three steps, and a summary before sending.
2. "Next" works only if the current step is correct.
3. "Back" never loses anything.
4. A draft is saved in the browser automatically.
5. It works with the keyboard, and with a screen reader.

## 2. Why several steps?

| One long page | Several steps |
| --- | --- |
| Everything is visible | Only a few questions at once |
| Good for people who fill it in often | Good for people who fill it in once |
| Simple | More code |

Rule: up to about 8 fields, use one page. And before you build steps, ask if **all** questions are necessary. The best form is a short one.

## 3. The most important decision

**One form for all steps, or one form per step?** We use one `useForm` for everything:

- The schema describes the whole application.
- The values stay when a step disappears, because RHF keeps them.
- At the end, there is one object to send.

Each step knows which fields belong to it. `trigger(fields)` checks only these.

## 4. The schema and the steps

```ts
// src/application.ts
import { z } from "zod";

export const applicationSchema = z.object({
  person: z.object({
    name: z.string().trim().min(2, "Please enter your full name"),
    email: z.email("Please enter an email address like name@mail.com"),
  }),
  jobs: z
    .array(
      z.object({
        company: z.string().trim().min(1, "Which company?"),
        years: z.number("How many years?").min(0, "0 or more").max(60, "Please check this"),
      }),
    )
    .max(5, "Please choose the 5 most important ones"),
  motivation: z.string().trim().min(20, "Please write at least 20 characters"),
});

export type Application = z.infer<typeof applicationSchema>;

export const steps = [
  { title: "About you", fields: ["person"] },
  { title: "Experience", fields: ["jobs"] },
  { title: "Motivation", fields: ["motivation"] },
  { title: "Check and send", fields: [] },
] as const satisfies readonly { title: string; fields: readonly (keyof Application)[] }[];

/** The step that contains a field with an error. */
export function findStepOf(field: string): number {
  return steps.findIndex((step) => step.fields.some((name) => name === field));
}
```

`as const satisfies ...` does two things: TypeScript checks that every field name really exists in `Application`, and it still knows the exact texts (Lesson 81).

## 5. The draft

```ts
// src/draft.ts
import { z } from "zod";
import type { Application } from "./application";

const KEY = "course:application-draft";

export const emptyApplication: Application = {
  person: { name: "", email: "" },
  jobs: [],
  motivation: "",
};

// A draft may be incomplete, but its form must be right
const draftSchema = z.object({
  person: z.object({ name: z.string(), email: z.string() }),
  jobs: z.array(z.object({ company: z.string(), years: z.number().catch(0) })),
  motivation: z.string(),
});

export function loadDraft(): Application {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return draftSchema.catch(emptyApplication).parse(saved);
  } catch {
    return emptyApplication;
  }
}

export function saveDraft(values: unknown) {
  try {
    localStorage.setItem(KEY, JSON.stringify(values));
  } catch {
    // The storage is full or blocked. The form still works.
  }
}

export function clearDraft() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing to do
  }
}
```

Why a second schema? A draft with an empty name is **normal**, but the application schema would refuse it. The draft schema checks only that the data has the right shape. `.catch(emptyApplication)` uses the empty form if something is broken.

`NaN` (an empty number field) becomes `null` in JSON. `.catch(0)` repairs it.

**Be careful with drafts:** on a shared computer, the next person can read them. Never save passwords or health data like this, and offer a button to delete the draft.

## 6. The steps

```tsx
// src/TextField.tsx
import { useId } from "react";
import type { ComponentProps } from "react";

type Props = ComponentProps<"input"> & { label: string; error?: string };

function TextField({ label, error, ...rest }: Props) {
  const id = useId();

  return (
    <div>
      <label htmlFor={id}>{label}</label>{" "}
      <input
        id={id}
        aria-invalid={error !== undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        {...rest}
      />
      <p className="error" id={`${id}-error`}>
        {error}
      </p>
    </div>
  );
}

export default TextField;
```

```tsx
// src/steps.tsx
import { useFieldArray, useFormContext, useWatch } from "react-hook-form";
import TextField from "./TextField";
import type { Application } from "./application";

export function PersonStep() {
  const {
    register,
    formState: { errors },
  } = useFormContext<Application>();

  return (
    <>
      <TextField
        label="Full name"
        autoComplete="name"
        error={errors.person?.name?.message}
        {...register("person.name")}
      />
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        error={errors.person?.email?.message}
        {...register("person.email")}
      />
    </>
  );
}

export function JobsStep() {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<Application>();
  const { fields, append, remove } = useFieldArray({ control, name: "jobs" });

  return (
    <>
      {fields.length === 0 && <p>No jobs yet? That is fine. You can continue.</p>}
      {fields.map((field, index) => (
        <div key={field.id} className="card">
          <TextField
            label={`Company ${index + 1}`}
            error={errors.jobs?.[index]?.company?.message}
            {...register(`jobs.${index}.company`)}
          />
          <TextField
            label={`Years in company ${index + 1}`}
            type="number"
            error={errors.jobs?.[index]?.years?.message}
            {...register(`jobs.${index}.years`, { valueAsNumber: true })}
          />
          <button type="button" onClick={() => remove(index)}>
            Remove company {index + 1}
          </button>
        </div>
      ))}
      <button
        type="button"
        disabled={fields.length >= 5}
        onClick={() => append({ company: "", years: 1 })}
      >
        Add a job
      </button>
    </>
  );
}

export function MotivationStep() {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<Application>();
  const length = useWatch({ control, name: "motivation" }).trim().length;

  return (
    <>
      <label>
        Why do you want to work with us?
        <br />
        <textarea
          rows={5}
          cols={36}
          aria-describedby="motivation-info"
          {...register("motivation")}
        />
      </label>
      <p className="hint" id="motivation-info">
        {length < 20 ? `${20 - length} more characters` : "Perfect"}
      </p>
      <p className="error">{errors.motivation?.message}</p>
    </>
  );
}

export function SummaryStep({ onEdit }: { onEdit: (step: number) => void }) {
  const { person, jobs, motivation } = useFormContext<Application>().getValues();

  return (
    <dl>
      <dt>
        <strong>About you</strong>{" "}
        <button type="button" aria-label="Edit about you" onClick={() => onEdit(0)}>
          Edit
        </button>
      </dt>
      <dd>
        {person.name}, {person.email}
      </dd>
      <dt>
        <strong>Experience</strong>{" "}
        <button type="button" aria-label="Edit experience" onClick={() => onEdit(1)}>
          Edit
        </button>
      </dt>
      <dd>
        {jobs.length === 0
          ? "None"
          : jobs.map((job) => `${job.company} (${job.years} years)`).join(", ")}
      </dd>
      <dt>
        <strong>Motivation</strong>{" "}
        <button type="button" aria-label="Edit motivation" onClick={() => onEdit(2)}>
          Edit
        </button>
      </dt>
      <dd>{motivation}</dd>
    </dl>
  );
}
```

`SummaryStep` uses `getValues()`. The values can't change while the summary is visible, so nothing has to be watched.

## 7. The form

```tsx
// src/ApplicationForm.tsx
import { useEffect, useRef, useState } from "react";
import type { SubmitEvent } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";
import type { FieldErrors } from "react-hook-form";
import { applicationSchema, findStepOf, steps } from "./application";
import type { Application } from "./application";
import { clearDraft, emptyApplication, loadDraft, saveDraft } from "./draft";
import { JobsStep, MotivationStep, PersonStep, SummaryStep } from "./steps";

async function sendApplication(_values: Application) {
  await new Promise((resolve) => setTimeout(resolve, 800)); // a POST request in reality
}

function ApplicationForm() {
  const [step, setStep] = useState(0);
  const [isSent, setIsSent] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const form = useForm({
    resolver: zodResolver(applicationSchema),
    mode: "onTouched",
    defaultValues: loadDraft(),
  });
  const { subscribe, trigger, handleSubmit, reset, setError, formState } = form;
  const isLast = step === steps.length - 1;

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const unsubscribe = subscribe({
      formState: { values: true },
      callback: ({ values }) => {
        clearTimeout(timer);
        timer = setTimeout(() => saveDraft(values), 400);
      },
    });
    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, [subscribe]);

  function goTo(next: number) {
    setStep(next);
    headingRef.current?.focus();
  }

  async function handleNext(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const isCorrect = await trigger(steps[step].fields, { shouldFocus: true });
    if (isCorrect) goTo(step + 1);
  }

  async function send(values: Application) {
    try {
      await sendApplication(values);
      reset(emptyApplication);
      clearDraft();
      setIsSent(true);
    } catch {
      setError("root", { message: "No connection. Your application is saved here." });
    }
  }

  function goToFirstError(errors: FieldErrors<Application>) {
    goTo(Math.max(0, findStepOf(Object.keys(errors)[0])));
  }

  function handleSend(event: SubmitEvent<HTMLFormElement>) {
    return handleSubmit(send, goToFirstError)(event);
  }

  if (isSent) return <p role="status">Thank you! We will write to you soon.</p>;

  return (
    <FormProvider {...form}>
      <ol style={{ display: "flex", flexWrap: "wrap", gap: 24, paddingLeft: 20 }}>
        {steps.map(({ title }, index) => (
          <li key={title} aria-current={index === step ? "step" : undefined}>
            {index === step ? <strong>{title}</strong> : title} {index < step && "✓"}
          </li>
        ))}
      </ol>
      <form onSubmit={isLast ? handleSend : handleNext} noValidate>
        <h3 ref={headingRef} tabIndex={-1}>
          Step {step + 1} of {steps.length}: {steps[step].title}
        </h3>
        {step === 0 && <PersonStep />}
        {step === 1 && <JobsStep />}
        {step === 2 && <MotivationStep />}
        {step === 3 && <SummaryStep onEdit={goTo} />}
        <p>
          {step > 0 && (
            <button type="button" onClick={() => goTo(step - 1)}>
              Back
            </button>
          )}
          <button disabled={formState.isSubmitting}>
            {isLast ? (formState.isSubmitting ? "Sending..." : "Send") : "Next"}
          </button>
        </p>
        {formState.errors.root && <p role="alert">{formState.errors.root.message}</p>}
      </form>
    </FormProvider>
  );
}

export default ApplicationForm;
```

**Line by line:**

1. **`subscribe`** calls a function when values change, **without** rendering. It is the right tool for side effects such as saving. The timer waits until the user stops typing (Lesson 70).
2. **`handleNext`** checks only the fields of this step. `trigger` returns a promise with `true` or `false`.
3. **The Enter key** sends a form. On the first steps it means "Next", because `onSubmit` changes.
4. **The second function of `handleSubmit`** is called when something is wrong. An old draft could contain an error in step 1. Then we go there. Otherwise the button "Send" would do nothing, and nobody would know why.
5. **`headingRef.current?.focus()`**: after "Next", a screen reader reads the new title. Without it, the user would not notice that the step has changed (Lesson 90).
6. **`setStep` and the focus:** the heading is the same element in all steps, and only its text changes. So it can get the focus immediately.

## 8. Tests

```tsx
// src/ApplicationForm.test.tsx
// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import ApplicationForm from "./ApplicationForm";
import { emptyApplication, loadDraft } from "./draft";

beforeEach(() => localStorage.clear());
afterEach(cleanup);

async function fillFirstStep(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText("Full name"), "Anna Petrosyan");
  await user.type(screen.getByLabelText("Email"), "anna@mail.com");
  await user.click(screen.getByRole("button", { name: "Next" }));
}

it("stays on the step until it is correct", async () => {
  const user = userEvent.setup();
  render(<ApplicationForm />);
  await user.click(screen.getByRole("button", { name: "Next" }));

  expect(await screen.findByText("Please enter your full name")).toBeDefined();
  expect(screen.getByRole("heading").textContent).toContain("Step 1");
  expect(document.activeElement).toBe(screen.getByLabelText("Full name"));
});

it("collects all steps and sends them", async () => {
  const user = userEvent.setup();
  render(<ApplicationForm />);
  await fillFirstStep(user);

  await user.click(await screen.findByRole("button", { name: "Add a job" }));
  await user.type(screen.getByLabelText("Company 1"), "Teltac");
  await user.click(screen.getByRole("button", { name: "Next" }));

  await user.type(await screen.findByRole("textbox"), "I like to build useful things.");
  await user.click(screen.getByRole("button", { name: "Next" }));

  expect(await screen.findByText("Teltac (1 years)")).toBeDefined();
  await user.click(screen.getByRole("button", { name: "Send" }));
  expect(await screen.findByText(/Thank you/, {}, { timeout: 2000 })).toBeDefined();
  expect(loadDraft()).toEqual(emptyApplication);
});

it("restores the draft after a reload", async () => {
  const user = userEvent.setup();
  const { unmount } = render(<ApplicationForm />);
  await user.type(screen.getByLabelText("Full name"), "Ben");
  await vi.waitFor(() => expect(loadDraft().person.name).toBe("Ben"), { timeout: 2000 });
  unmount();

  render(<ApplicationForm />);
  expect((screen.getByLabelText("Full name") as HTMLInputElement).value).toBe("Ben");
});

it("ignores a broken draft", () => {
  localStorage.setItem("course:application-draft", '{"person": 5}');
  expect(loadDraft()).toEqual(emptyApplication);
});
```

## 9. Common bugs

| Problem | Cause |
| --- | --- |
| The values of step 1 are gone | One `useForm` in each step, or `shouldUnregister: true` for the whole form |
| "Send" does nothing | There is an error in a step that isn't visible |
| "Back" sends the form | `type="button"` is missing |
| The form becomes slow | `watch()` for the draft. Use `subscribe` |

## 10. Improvements

1. **Easy:** "1 year" and "2 years" in the summary.
2. **Easy:** a button "Delete my draft".
3. **Medium:** upload a CV as a PDF in step 2 (Lesson 132).
4. **Medium:** the step in the address, `?step=2`, so that the Back button of the browser works. What should happen if someone opens step 3 directly?
5. **Difficult:** rewrite the checkout of Project 3 with React Hook Form and Zod. Compare the number of lines.

## Chapter 3 review

**Key takeaways**

- One form for all steps, and `trigger` for a part of it.
- A draft needs its own, softer schema.
- `subscribe` is for side effects, and `useWatch` is for showing something.
- Tell the user where they are, and take care of the focus.

**Terminology**

| Term | Meaning |
| --- | --- |
| Draft | Unfinished input that is saved |
| `trigger` | Start the check from code |
| `subscribe` | React to changes without rendering |

**Knowledge assessment**

1. Why don't we use the application schema for the draft?
2. How do you check only one step?
3. What happens in this form when the user presses Enter in step 1?
4. Which tool do you use to show the number of characters, and which one to save the draft?

::: details Show the answers
1. An unfinished form isn't correct yet. The strict schema would throw the draft away.
2. `trigger([...fields])`.
3. It works like "Next".
4. `useWatch` for showing, `subscribe` for saving.
:::

## Module 11 is complete

You can now build every kind of form: simple, dynamic, with files, and with several steps. In Module 12, you learn testing in detail: Vitest, Testing Library, Playwright, and the tools for finding bugs.
