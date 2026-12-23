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
