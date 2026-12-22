import type { SubmitEvent } from "react";
import { Navigate, useLocation } from "react-router";
import { useAuth } from "./auth";

function LoginPage() {
  const { userName, login } = useAuth();
  const location = useLocation();
  const from: unknown = location.state?.from;

  if (userName !== null) {
    return <Navigate to={typeof from === "string" ? from : "/courses"} replace />;
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get("name")).trim();
    if (name !== "") login(name);
  }

  return (
    <form onSubmit={handleSubmit}>
      <h3>Login</h3>
      <label>
        Your name <input name="name" required />
      </label>
      <button>Log in</button>
    </form>
  );
}

export default LoginPage;
