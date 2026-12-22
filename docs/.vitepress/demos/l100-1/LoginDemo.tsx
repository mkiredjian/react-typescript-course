import { useState } from "react";
import type { SubmitEvent } from "react";
import NetworkLog from "./NetworkLog";
import { ApiError, request, setAccessToken } from "./http";

type User = { name: string; email: string };

async function login(email: string, password: string): Promise<User> {
  const { accessToken } = await request<{ accessToken: string }>("/api/login", {
    method: "POST",
    body: { email, password },
  });
  setAccessToken(accessToken);
  return request<User>("/api/me");
}

function getMessage(error: unknown) {
  return error instanceof ApiError ? error.message : "No connection";
}

function LoginForm({ onLogin }: { onLogin: (user: User) => void }) {
  const [error, setError] = useState("");
  const [isSending, setIsSending] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setIsSending(true);
    setError("");
    try {
      onLogin(await login(String(values.get("email")), String(values.get("password"))));
    } catch (caught) {
      setError(getMessage(caught));
      setIsSending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <label>
        Email{" "}
        <input
          name="email"
          type="email"
          autoComplete="username"
          defaultValue="anna@example.com"
        />
      </label>
      <br />
      <label>
        Password <input name="password" type="password" autoComplete="current-password" />
      </label>
      <br />
      <button disabled={isSending}>{isSending ? "Please wait..." : "Log in"}</button>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}

function LoginDemo() {
  const [user, setUser] = useState<User | null>(null);
  const [orders, setOrders] = useState("");

  async function loadOrders() {
    setOrders("Loading...");
    try {
      const data = await request<{ id: number; total: number }[]>("/api/orders");
      setOrders(data.map((order) => `Order ${order.id}: €${order.total}`).join(", "));
    } catch (error) {
      setOrders(getMessage(error));
    }
  }

  return (
    <>
      {user ? (
        <p>
          Hello, {user.name}! <button onClick={() => setUser(null)}>Leave</button>
        </p>
      ) : (
        <LoginForm onLogin={setUser} />
      )}
      <button onClick={loadOrders}>Load my orders</button> {orders}
      <NetworkLog />
    </>
  );
}

export default LoginDemo;
