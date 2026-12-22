# Lesson 102: Reliable requests, CORS and the development proxy

Module 8, Chapter 3. The goal is to be prepared for slow servers, lost connections, and the most famous error message in web development.

## Networks fail

On your computer, the server answers in 5 milliseconds and never fails. Your users sit in a train. Plan for these situations:

| Situation | What the user should experience |
| --- | --- |
| Slow | They see at once that something is happening |
| Short failure | The app tries again by itself |
| No connection | A clear message, and nothing is lost |
| The server is broken | A clear message, and a button "Try again" |
| Only one part fails | The rest of the page still works |

## Trying again

```ts
// src/http.ts
import { fetch } from "./server"; // remove this line to use the real fetch

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const timeout = AbortSignal.timeout(5000);
  const response = await fetch(url, {
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });
  if (!response.ok) {
    throw new ApiError(response.status, `The server answered with ${response.status}`);
  }
  return response.json();
}
```

**A timeout is new here.** `fetch` has none, so it can wait for minutes. `AbortSignal.timeout(5000)` cancels after five seconds. `AbortSignal.any` combines it with the signal from TanStack Query: the first one that fires cancels the request.

```tsx
// src/RetryDemo.tsx
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import NetworkLog from "./NetworkLog";
import { ApiError, getJson } from "./http";

const queryClient = new QueryClient();

function shouldRetry(failureCount: number, error: Error) {
  if (error instanceof ApiError && error.status < 500) return false;
  return failureCount < 3;
}

function getMessage(error: Error) {
  if (error.name === "TimeoutError") return "The server is too slow.";
  if (error instanceof ApiError) return error.message;
  return "No connection.";
}

function Panel({ title, url }: { title: string; url: string }) {
  const { data, error, isFetching, failureCount, refetch } = useQuery({
    queryKey: ["panel", url],
    queryFn: ({ signal }) => getJson<unknown>(url, signal),
    enabled: false, // only for the demo: it starts with the button
    retry: shouldRetry,
    retryDelay: (attempt) => 500 * 2 ** attempt,
  });

  return (
    <section className="card">
      <strong>{title}</strong>{" "}
      <button disabled={isFetching} onClick={() => refetch()}>
        {error ? "Try again" : "Load"}
      </button>
      <p>
        {isFetching && failureCount === 0 && "Loading..."}
        {isFetching && failureCount > 0 && `This takes longer. Attempt ${failureCount + 1}...`}
        {!isFetching && error && <span role="alert">{getMessage(error)}</span>}
        {!isFetching && !error && data !== undefined && JSON.stringify(data)}
      </p>
    </section>
  );
}

function RetryDemo() {
  return (
    <QueryClientProvider client={queryClient}>
      <Panel title="A busy server" url="/api/flaky" />
      <Panel title="A wrong address" url="/api/unknown" />
      <Panel title="A very slow server" url="/api/slow" />
      <NetworkLog />
    </QueryClientProvider>
  );
}

export default RetryDemo;
```

<LiveDemo name="l102-1/RetryDemo" />

**What you see:**

- **The busy server** fails twice with 503. The third attempt works, and the user didn't have to do anything.
- **The wrong address** gives 404. There is only one attempt, because the answer would not change.
- **The slow server** is cancelled after five seconds and tried again. That is a long time! For a real app, decide if a timeout should be repeated at all.

### Why do the pauses grow?

`500 * 2 ** attempt` gives 0.5, 1, 2 seconds. This is called **exponential backoff**. If ten thousand apps tried again immediately, a server with problems would never recover.

## Messages for the user

| Bad | Good |
| --- | --- |
| Error 503 | We can't load your orders at the moment. Please try again in a few minutes. |
| TypeError: Failed to fetch | You seem to be offline. |
| An error occurred | Your comment was not saved. The text is still in the field. |

A good message answers three questions: What doesn't work? Is my data lost? What can I do?

### Only one part fails

With `throwOnError: true`, a query sends its error to the next error boundary (Lesson 76). So each area of a dashboard can fail alone:

```tsx
<QueryErrorResetBoundary>
  {({ reset }) => (
    <ErrorBoundary
      onReset={reset}
      fallbackRender={({ resetErrorBoundary }) => (
        <p role="alert">
          The chart can't be shown.{" "}
          <button onClick={resetErrorBoundary}>Try again</button>
        </p>
      )}
    >
      <SalesChart />
    </ErrorBoundary>
  )}
</QueryErrorResetBoundary>
```

`reset` tells TanStack Query that the failed queries may run again.

## CORS

Sooner or later you see this in the console:

```text
Access to fetch at 'http://localhost:8080/api/products' from origin
'http://localhost:5173' has been blocked by CORS policy
```

### What does it mean?

An **origin** is the protocol, the name and the port together. `http://localhost:5173` (Vite) and `http://localhost:8080` (Spring) are **two different origins**.

The browser protects the user: JavaScript from one origin may not read answers from another one, **unless the other server allows it**. Otherwise any website could read your emails while you are logged in there.

```text
Browser ──► GET /api/products     Origin: http://localhost:5173 ──► Server
Browser ◄── Access-Control-Allow-Origin: http://localhost:5173 ◄── Server   ✅
Browser ◄── (without this header)                              ◄── Server   ❌ blocked
```

Before some requests, for example with `DELETE` or an `Authorization` header, the browser asks first with an `OPTIONS` request. This is the **preflight**.

### Three important facts

1. The **server** must be changed, not your React code.
2. Postman and `curl` always work, because CORS is a rule of **browsers**.
3. `mode: "no-cors"` is not a solution. The error disappears, but you can't read the answer.

### Solution 1: allow it on the server

```java
@Configuration
class WebConfig implements WebMvcConfigurer {
  @Override
  public void addCorsMappings(CorsRegistry registry) {
    registry.addMapping("/api/**")
        .allowedOrigins("http://localhost:5173", "https://shop.example.com")
        .allowedMethods("GET", "POST", "PUT", "PATCH", "DELETE")
        .allowCredentials(true);
  }
}
```

With Spring Security, also turn on `cors` in the security configuration. Otherwise the preflight gets a 401. Never allow all origins together with cookies.

### Solution 2: the development proxy

Often the finished app and the API have the same address, so CORS is only a problem during development. Then let Vite forward the requests:

```ts
// vite.config.ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": "http://localhost:8080",
    },
  },
});
```

```text
Browser ──► localhost:5173/api/products ──► Vite ──► localhost:8080/api/products
             the same origin: no CORS
```

In the code you write only `fetch("/api/products")`. The proxy exists **only** with `npm run dev`. The published app needs its own solution, for example a rule in Nginx or Netlify (Module 15).

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Repeating a 404 or 422 | Repeat only 5xx and lost connections |
| Repeating a `POST` automatically | It could create things twice |
| No timeout | `AbortSignal.timeout(...)` |
| Trying to solve CORS in React | Change the server, or use the proxy |
| `http://localhost:8080` in the code | A relative address with a proxy, or `VITE_API_URL` |

## Exercises

**Exercise 1.** Your app runs at `https://shop.example.com`. Which of these are the same origin? (a) `https://shop.example.com/api`. (b) `https://api.example.com`. (c) `http://shop.example.com`.

**Exercise 2.** A request works in Postman, but not in the browser. What is the most probable reason?

**Exercise 3.** Improve this message: "Error: Request failed with status code 500", after sending a long contact form.

## Solutions

**Exercise 1.** Only (a). (b) has another name, and (c) has another protocol.

**Exercise 2.** CORS. Look into the console and at the headers of the answer in the Network tab.

**Exercise 3.** For example: "Your message could not be sent, because our server has a problem. Your text is still here. Please try again in a few minutes."
