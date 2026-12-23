import type { ReactNode } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { Link, Navigate, useLocation } from "react-router";
import { loginSchema, registerSchema } from "../../../shared/schemas";
import { ApiError, getErrorText } from "../../lib/http";
import Button from "../../ui/Button";
import Field from "../../ui/Field";
import { meQuery, useLogin, useRegister } from "./useAuth";

type FrameProps = { title: string; error: Error | null; children: ReactNode; footer: ReactNode };

function AuthFrame({ title, error, children, footer }: FrameProps) {
  const { data: user } = useQuery(meQuery);
  const location = useLocation();
  if (user) return <Navigate to={location.state?.from ?? "/"} replace />;

  return (
    <main className="mx-auto max-w-sm p-6">
      <p className="mb-1 font-semibold text-brand">Teamboard</p>
      <h1 className="mb-6 text-2xl font-bold">{title}</h1>
      {children}
      {error && (
        <p role="alert" className="mt-4 text-red-700">
          {getErrorText(error)}
        </p>
      )}
      <p className="mt-6">{footer}</p>
    </main>
  );
}

export function LoginPage() {
  const login = useLogin();
  const { state } = useLocation();
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });
  const { errors } = formState;

  return (
    <AuthFrame
      title="Log in"
      error={login.error}
      footer={
        <>
          No account yet?{" "}
          <Link to="/register" state={state} className="underline">
            Register
          </Link>
        </>
      }
    >
      <form
        noValidate
        className="grid gap-4"
        onSubmit={(event) => handleSubmit((input) => login.mutate(input))(event)}
      >
        <Field label="Email" error={errors.email?.message}>
          {(control) => (
            <input {...control} {...register("email")} type="email" autoComplete="username" />
          )}
        </Field>
        <Field label="Password" error={errors.password?.message}>
          {(control) => (
            <input
              {...control}
              {...register("password")}
              type="password"
              autoComplete="current-password"
            />
          )}
        </Field>
        <Button type="submit" variant="primary" disabled={login.isPending}>
          {login.isPending ? "Please wait..." : "Log in"}
        </Button>
      </form>
    </AuthFrame>
  );
}

export function RegisterPage() {
  const createAccount = useRegister();
  const { state } = useLocation();
  const { register, handleSubmit, setError, formState } = useForm({
    resolver: zodResolver(registerSchema),
    mode: "onTouched",
    defaultValues: { name: "", email: "", password: "" },
  });
  const { errors } = formState;

  const send = handleSubmit;
  const showServerErrors = (error: Error) => {
    const message = error instanceof ApiError ? error.fieldErrors.email : undefined;
    if (message) setError("email", { message }, { shouldFocus: true });
  };

  return (
    <AuthFrame
      title="Create an account"
      error={createAccount.error}
      footer={
        <>
          You have an account?{" "}
          <Link to="/login" state={state} className="underline">
            Log in
          </Link>
        </>
      }
    >
      <form
        noValidate
        className="grid gap-4"
        onSubmit={(event) =>
          send((input) => createAccount.mutate(input, { onError: showServerErrors }))(event)
        }
      >
        <Field label="Name" error={errors.name?.message}>
          {(control) => <input {...control} {...register("name")} autoComplete="name" />}
        </Field>
        <Field label="Email" error={errors.email?.message}>
          {(control) => (
            <input {...control} {...register("email")} type="email" autoComplete="username" />
          )}
        </Field>
        <Field label="Password" error={errors.password?.message}>
          {(control) => (
            <input
              {...control}
              {...register("password")}
              type="password"
              autoComplete="new-password"
            />
          )}
        </Field>
        <Button type="submit" variant="primary" disabled={createAccount.isPending}>
          {createAccount.isPending ? "Please wait..." : "Register"}
        </Button>
      </form>
    </AuthFrame>
  );
}
