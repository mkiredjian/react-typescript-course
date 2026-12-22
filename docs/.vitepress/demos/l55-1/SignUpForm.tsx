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
