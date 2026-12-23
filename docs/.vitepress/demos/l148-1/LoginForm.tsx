import { useState } from "react";
import type { SubmitEvent } from "react";

type Props = {
  onLogin: (email: string, password: string) => Promise<"ok" | "wrong" | "too-many">;
};

const messages = {
  wrong: "The email or the password is wrong.",
  "too-many": "Too many attempts. Please wait a few minutes.",
};

function LoginForm({ onLogin }: Props) {
  const [error, setError] = useState("");
  const [isVisible, setIsVisible] = useState(false);
  const [isSending, setIsSending] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setError("");
    setIsSending(true);
    try {
      const result = await onLogin(String(data.get("email")), String(data.get("password")));
      if (result !== "ok") setError(messages[result]);
    } catch {
      setError("No connection. Please try again.");
    } finally {
      setIsSending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <p>
        <label>
          Email <input name="email" type="email" autoComplete="username" required />
        </label>
      </p>
      <p>
        <label>
          Password{" "}
          <input
            name="password"
            type={isVisible ? "text" : "password"}
            autoComplete="current-password"
            required
          />
        </label>
        <button type="button" aria-pressed={isVisible} onClick={() => setIsVisible(!isVisible)}>
          Show password
        </button>
      </p>
      <button disabled={isSending}>{isSending ? "Please wait..." : "Log in"}</button>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}

export default LoginForm;
