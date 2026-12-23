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
