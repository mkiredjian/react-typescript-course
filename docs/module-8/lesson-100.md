# Lesson 100: Login with JWT

Module 8, Chapter 3. The goal is to understand what a token is, where it belongs, and how a login works.

## Why do we need a token?

HTTP has no memory. The server doesn't know that the request for `/api/orders` comes from the same person who logged in a minute ago. So each request must carry a **proof**.

There are two common ways:

| | Session cookie | Access token (often a JWT) |
| --- | --- | --- |
| After the login | The server stores a session and sends its id as a cookie | The server sends a signed text |
| Later requests | The browser adds the cookie automatically | Your code adds a header |
| The server must remember something | Yes | Not for the access token |
| Good for | A website with its own server | Several services, mobile apps, a separate API |

A session cookie is simple and very safe. If your React app and your server have the same address, it is often the **better** choice. We look at tokens here because many companies use them, and because they need more work in the frontend.

## What is a JWT?

A **JSON Web Token** has three parts, separated by dots:

```text
eyJhbGciOiJIUzI1NiJ9 . eyJzdWIiOiI3IiwibmFtZSI6IkFubmEiLCJleHAiOjE4MDB9 . 4pcPyMD09olPSyXnrXCjTw
      header                              payload                              signature
```

The payload is only encoded, **not encrypted**. Everybody who has the token can read it:

```json
{ "sub": "7", "name": "Anna", "role": "customer", "exp": 1800000000 }
```

- `sub` is the user, and `exp` is the time when the token ends.
- The **signature** proves that the server created it. If someone changes `"customer"` to `"admin"`, the signature is wrong, and the server refuses it.

So: never put secrets into a JWT. And the browser can read the payload to show a name, but only the **server** can check if it is true.

## Two tokens

A stolen token is dangerous until it ends. So it should end soon. But nobody wants to log in every ten minutes. The solution is a pair:

| | Access token | Refresh token |
| --- | --- | --- |
| Used for | Every request | Only to get a new access token |
| Valid for | 5–15 minutes | Days or weeks |
| Where in the browser | In memory, a variable | In an `HttpOnly` cookie |
| Can JavaScript read it? | Yes | **No** |

Lesson 101 uses the refresh token. Here we work with the access token.

## Where to keep a token

This is the most discussed question of this topic. First, the danger: **XSS** means that an attacker brings their own JavaScript into your page, for example through a hacked npm package. This script can do everything that your code can do.

| Place | Script of an attacker can take it away? | After a refresh of the page |
| --- | --- | --- |
| `localStorage` | **Yes**, with one line | Still there |
| A variable in memory | Much more difficult | Gone, ask the server again |
| `HttpOnly` cookie | **No** | Still there |

**Recommendation:** the refresh token in an `HttpOnly`, `Secure` and `SameSite` cookie, set by the server. The access token only in memory.

You will see many tutorials with `localStorage.setItem("token", ...)`. It is simple, but one successful attack is enough to steal the login, and the attacker can use it from their own computer.

No place is perfect. During an attack, a script can also send requests **from your page**. So preventing XSS is always the first step (Module 13).

## Example

```ts
// src/http.ts
import { fetch } from "./server"; // remove this line to use the real fetch

let accessToken: string | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

type Options = { method?: string; body?: unknown; signal?: AbortSignal };

export async function request<T>(url: string, options: Options = {}): Promise<T> {
  const { method = "GET", body, signal } = options;

  const headers = new Headers();
  if (body !== undefined) headers.set("Content-Type", "application/json");
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);

  const response = await fetch(url, {
    method,
    headers,
    signal,
    credentials: "include",
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (!response.ok) {
    const problem = await response.json().catch(() => ({}));
    throw new ApiError(response.status, problem.message ?? "The request failed");
  }
  return response.status === 204 ? (undefined as T) : response.json();
}
```

**What is new:**

1. `accessToken` is a normal variable in the module. Only `setAccessToken` can change it, and it isn't exported.
2. The header `Authorization: Bearer ...` is the standard. "Bearer" means: who carries this token has the right.
3. `credentials: "include"` sends cookies too, also if the API has another address. The cookie with the refresh token needs this.

```tsx
// src/LoginDemo.tsx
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
```

<LiveDemo name="l100-1/LoginDemo" />

**Try this** (the password is `demo`):

1. Load the orders without a login. The answer is 401.
2. Log in with a wrong password, then with the correct one.
3. Load the orders immediately. It works.
4. Wait **8 seconds** and load them again. The token is too old, so the answer is 401 again.

Step 4 would be terrible for a real user. Lesson 101 solves it.

"Leave" hides the user, but it isn't a real logout: the token still exists. A real logout also removes the token and tells the server. We add it in Lesson 101 too.

### Details of a good login form

- `autoComplete="username"` and `"current-password"` help password managers. Never forbid pasting a password.
- The message says "The email **or** the password is wrong". A message like "this email doesn't exist" tells an attacker who has an account.
- The password goes only into the request. Don't keep it in a global state, and never log it.

## What to check on the server

The frontend can only be polite. The server must check **for each request**: is the signature correct, has the token ended, and may this user see **this** order? The last question is forgotten most often. If `/api/orders/31` returns the order of another customer, because someone changed the number, that is one of the most common security holes.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| The token in `localStorage` | In memory, and the refresh token in an `HttpOnly` cookie |
| Trusting the role in the payload | Use it only to show or hide things. The server decides |
| The token in the address, `?token=...` | Addresses are stored in logs. Use the header |
| A token that is valid for months | A few minutes, together with a refresh token |
| Writing your own cryptography | Use a well-known library, such as Spring Security |

## Exercises

**Exercise 1.** Someone changes `"role": "customer"` to `"role": "admin"` in their token. What happens in a badly written frontend, and what happens on the server?

**Exercise 2.** Why isn't a JWT a good place for a credit card number?

**Exercise 3.** After a refresh of the page, the variable `accessToken` is `null`. Is the user logged out?

## Solutions

**Exercise 1.** The frontend may show the admin menu, because it only reads the payload. The server checks the signature, which doesn't fit any more, and answers with 401.

**Exercise 2.** The payload is not encrypted. Everybody who sees the token can read it.

**Exercise 3.** Not necessarily. If the refresh token in the cookie is still valid, the app can ask for a new access token when it starts. That is the next lesson.
