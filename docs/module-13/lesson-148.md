# Lesson 148: Secure login, and where the token lives

Module 13, Chapter 1. The goal is to compare the ways to log in, and to know the small details that many apps forget.

You built a login with tokens in Lessons 100 and 101. Now we look at it with the eyes of an attacker.

## Three designs

```text
1. Session cookie            2. Two tokens                3. BFF
   Browser ─cookie─► Server     Browser ─token──► API        Browser ─cookie─► BFF ─token─► API
                                access: in memory            the browser never sees a token
                                refresh: HttpOnly cookie
```

A **BFF** (backend for frontend) is a small server that belongs to your React app. It keeps the tokens and passes the requests on.

| | Session cookie | Two tokens | BFF |
| --- | --- | --- | --- |
| Can XSS **steal** the login? | No | Only the short access token | No |
| Can XSS **use** the login while the page is open? | Yes | Yes | Yes |
| Protection against CSRF needed? | **Yes** | For the refresh request | **Yes** |
| Several APIs, or a mobile app | Difficult | Good | Good |
| Work | Little | Much | Medium |

**Recommendation:**

- One server and one website: **a session cookie**. It is old, simple and good. Spring Security does it by default.
- A login from another company (Google, Microsoft, Keycloak): **a BFF**, or a ready library.
- Two tokens in the browser: if you have a reason for them.

Look at the second line of the table again. **No storage protects you from XSS completely.** The first protection is always Lesson 147.

## What about `localStorage`?

| Place | Can foreign code read it? | After closing the browser |
| --- | --- | --- |
| `localStorage` | **Yes, everything, at once** | Stays |
| `sessionStorage` | Yes | Is deleted |
| A variable in memory | Difficult | Is deleted |
| `HttpOnly` cookie | **No** | As the server decides |

An `HttpOnly` cookie is set by the server, with all of these words:

```text
Set-Cookie: __Host-session=8f3a...; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=28800
```

| Word | Effect |
| --- | --- |
| `HttpOnly` | JavaScript can't see it |
| `Secure` | Is only sent with HTTPS |
| `SameSite=Lax` | Other websites can't send it along with a form |
| `__Host-` in the name | The browser accepts it only with `Secure`, with `Path=/`, and without a `Domain` |
| `Max-Age` | Ends after 8 hours |

In your React code, you see nothing of it. `fetch("/api/me")` sends the cookie automatically if the address is the same. For another address, you need `credentials: "include"`.

## CSRF in one picture

```text
1. Anna is logged in at bank.example (cookie).
2. Anna opens evil.example.
3. That page sends a form to bank.example/transfer.
4. The browser adds Anna's cookie. The bank thinks: it is Anna.
```

`SameSite=Lax` stops step 4 for forms with `POST`. The second layer is a **CSRF token**: a random value that only your own page can read. Spring Security sends it in the cookie `XSRF-TOKEN`, and expects it back in a header:

```ts
// src/csrf.ts
export function readCookie(name: string, cookies = document.cookie): string | null {
  const entry = cookies.split("; ").find((cookie) => cookie.startsWith(`${name}=`));
  return entry ? decodeURIComponent(entry.slice(name.length + 1)) : null;
}

export function csrfHeaders(method: string, cookies?: string): Record<string, string> {
  if (["GET", "HEAD"].includes(method)) return {};
  const token = readCookie("XSRF-TOKEN", cookies);
  return token ? { "X-XSRF-TOKEN": token } : {};
}
```

```ts
// src/csrf.test.ts
import { expect, it } from "vitest";
import { csrfHeaders, readCookie } from "./csrf";

it("finds the right cookie", () => {
  expect(readCookie("b", "a=1; b=2%3D3; bb=4")).toBe("2=3");
  expect(readCookie("c", "a=1")).toBeNull();
});

it("sends the token only with requests that change something", () => {
  const cookies = "theme=dark; XSRF-TOKEN=abc";
  expect(csrfHeaders("POST", cookies)).toEqual({ "X-XSRF-TOKEN": "abc" });
  expect(csrfHeaders("GET", cookies)).toEqual({});
});
```

This cookie is **not** `HttpOnly`, because your code must read it. That is right: it isn't a login. It only proves that the request comes from your page. Axios does this automatically with the same names, if the address is the same.

And one rule for everything: **a `GET` request never changes anything.** `GET /api/delete?id=5` can be started by a simple image on a foreign page.

## Login with another company

"Log in with Google" uses **OAuth 2** and **OpenID Connect**. The way for browser apps is called **Authorization Code with PKCE**:

1. Your app sends the user to Google. It remembers a random secret.
2. The user logs in **there**. Your app never sees the password.
3. Google sends the user back with a short code.
4. The code and the secret are exchanged for tokens.

Don't write this yourself. Use the library of the provider, or let the backend do it (`spring-boot-starter-oauth2-client`). In old tutorials, you find the "implicit flow", where the token is in the address. It isn't recommended anymore.

**Passkeys** go one step further: the user confirms with a fingerprint or a PIN, and there is no password that could be stolen. If you build something new, look at them.

## Small details of a good login form

```tsx
// src/LoginForm.tsx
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
```

```tsx
// src/LoginDemo.tsx
import { useRef, useState } from "react";
import LoginForm from "./LoginForm";

function LoginDemo() {
  const [user, setUser] = useState("");
  const attemptsRef = useRef(0);

  async function login(email: string, password: string) {
    await new Promise((resolve) => setTimeout(resolve, 500));
    attemptsRef.current += 1;
    if (attemptsRef.current > 3) return "too-many";
    if (email !== "anna@example.com" || password !== "demo") return "wrong";
    setUser(email);
    return "ok";
  }

  return user ? <p role="status">Welcome, {user}!</p> : <LoginForm onLogin={login} />;
}

export default LoginDemo;
```

<LiveDemo name="l148-1/LoginDemo" />

Use `anna@example.com` and `demo`, and never a real password in a demo.

1. **`autoComplete="username"` and `"current-password"`**: password managers recognize the fields. For a new password, it is `"new-password"`. Never forbid pasting. It only makes people choose shorter passwords.
2. **The same message for both errors.** "This email doesn't exist" would tell an attacker which people have an account.
3. **The limit after several attempts** must be on the server. The app only shows the message.
4. **The password is not in the state.** `FormData` reads it when it is needed. It should never be in a log or in an error report.

## Logging out means cleaning up

```ts
async function logout() {
  await fetch("/api/logout", { method: "POST" }); // the server deletes the session
  queryClient.clear();                            // data of the user in the cache
  sessionStorage.clear();                         // drafts and similar things
  window.location.assign("/login");               // a fresh page: the memory is empty too
}
```

On a shared computer, the next person must not find the invoices of Anna in the cache. The last line reloads the page completely. For once, this is right.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Deleting only the token in the browser | The session on the server must end too |
| The role of the user from `localStorage` | Ask the server (`/api/me`) |
| Reading a JWT and believing it | The browser may **show** its content, but only the server can check it |
| A token in the address: `?token=...` | Addresses end up in logs and in the history |
| Logging the request with the password | Leave out sensitive fields |

## Exercises

**Exercise 1.** A user changes `"role": "admin"` in `localStorage`. What should happen?

**Exercise 2.** "We encrypt the token before we save it in `localStorage`." Does that help?

**Exercise 3.** Why does the form show the same message for a wrong email and a wrong password? Where else must you think of this?

## Solutions

**Exercise 1.** At most, some buttons appear. Each request to the server must be refused with 403.

**Exercise 2.** No. The app must be able to decrypt it, so the key is in the app too. The foreign code runs in the same page and can use the same function.

**Exercise 3.** So that nobody can find out who has an account. The same is true for "Forgot password": always say "If there is an account, we have sent an email". And for the registration.
