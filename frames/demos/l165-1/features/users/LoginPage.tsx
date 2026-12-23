import type { SubmitEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Navigate, useLocation } from "react-router";
import { getErrorText } from "../../lib/http";
import Button from "../../ui/Button";
import Field from "../../ui/Field";
import { meQuery, useLogin } from "./useAuth";

function LoginPage() {
  const { data: user } = useQuery(meQuery);
  const login = useLogin();
  const location = useLocation();

  if (user) return <Navigate to={location.state?.from ?? "/"} replace />;

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    login.mutate({ email: String(data.get("email")), password: String(data.get("password")) });
  }

  return (
    <main className="mx-auto max-w-sm p-6">
      <h1 className="mb-6 text-2xl font-bold">Log in</h1>
      <form onSubmit={handleSubmit} className="grid gap-4">
        <Field label="Email">
          {(control) => (
            <input {...control} name="email" type="email" autoComplete="username" required />
          )}
        </Field>
        <Field label="Password">
          {(control) => (
            <input
              {...control}
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          )}
        </Field>
        <Button type="submit" variant="primary" disabled={login.isPending}>
          {login.isPending ? "Please wait..." : "Log in"}
        </Button>
        {login.isError && (
          <p role="alert" className="text-red-700">
            {getErrorText(login.error)}
          </p>
        )}
      </form>
    </main>
  );
}

export default LoginPage;
