# Lesson 61: Loading data with useEffect

Module 5, Chapter 1. The goal is to load data correctly, including a bug that many developers never notice: the race condition.

## The basic pattern

An effect can't be `async`, so we create an async function **inside** it:

```tsx
useEffect(() => {
  async function load() {
    const data = await fetchUser(id);
    setUser(data);
  }
  load();
}, [id]);
```

This works in simple tests, but three things are missing: a loading state, an error state, and protection against race conditions.

## What is a race condition?

The user clicks "Anna", then quickly "Ben". Two requests are running, and **you don't know which answer arrives first**:

```text
Click Anna  ├────────────── slow ──────────────► answer: Anna  (arrives last!)
Click Ben        ├── fast ──► answer: Ben
```

Ben's data appears first. Then Anna's late answer replaces it. The page says "Ben" is selected, but shows Anna's data.

**The solution:** when the user chooses somebody else, ignore the old answer. The cleanup function is the perfect place, because it runs exactly at that moment.

## A complete example

First, a function that imitates a server. Anna's data is slow on purpose:

```ts
// src/fakeApi.ts
export type User = { id: number; name: string; job: string };

const users: User[] = [
  { id: 1, name: "Anna", job: "Designer" },
  { id: 2, name: "Ben", job: "Developer" },
];

export async function fetchUser(id: number): Promise<User> {
  const delay = id === 1 ? 2000 : 300;
  await new Promise((resolve) => setTimeout(resolve, delay));

  const user = users.find((u) => u.id === id);
  if (user === undefined) throw new Error("This user doesn't exist");
  return user;
}
```

```tsx
// src/UserProfile.tsx
import { useEffect, useState } from "react";
import { fetchUser } from "./fakeApi";
import type { User } from "./fakeApi";

type State =
  | { status: "loading" }
  | { status: "success"; user: User }
  | { status: "error"; message: string };

function UserProfile({ userId }: { userId: number }) {
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    let isCurrent = true;

    async function load() {
      try {
        const user = await fetchUser(userId);
        if (isCurrent) setState({ status: "success", user });
      } catch (error) {
        if (isCurrent) {
          const message = error instanceof Error ? error.message : "Unknown error";
          setState({ status: "error", message });
        }
      }
    }

    load();

    return () => {
      isCurrent = false;
    };
  }, [userId]);

  if (state.status === "loading") return <p>Loading...</p>;
  if (state.status === "error") return <p role="alert">{state.message}</p>;

  return (
    <p>
      {state.user.name} works as a {state.user.job}.
    </p>
  );
}

export default UserProfile;
```

```tsx
// src/App.tsx
import { useState } from "react";
import UserProfile from "./UserProfile";

function App() {
  const [userId, setUserId] = useState(2);

  return (
    <div>
      <button onClick={() => setUserId(1)}>Anna (slow)</button>
      <button onClick={() => setUserId(2)}>Ben (fast)</button>
      <button onClick={() => setUserId(3)}>Nobody</button>
      <p>Selected: {userId}</p>
      <UserProfile key={userId} userId={userId} />
    </div>
  );
}

export default App;
```

<LiveDemo name="l61-1/App" />

Click "Anna" and immediately "Ben". Anna's late answer is ignored, and Ben stays on the screen.

**How it works:**

1. Each run of the effect has its **own** variable `isCurrent`. It is a closure.
2. If `userId` changes or the component disappears, the cleanup sets it to `false`.
3. When the late answer arrives, `if (isCurrent)` ignores it.

**Why `key={userId}`?** For a new user, the component should start again with "Loading...". The key resets its state, as you learned in Lesson 56.

## Cancelling the request

Ignoring an answer is enough for correctness, but the download continues. With a real `fetch`, you can also stop it:

```tsx
useEffect(() => {
  const controller = new AbortController();

  async function load() {
    try {
      const response = await fetch(`/api/users/${userId}`, {
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`Status ${response.status}`);
      setState({ status: "success", user: await response.json() });
    } catch (error) {
      if (controller.signal.aborted) return;
      setState({ status: "error", message: "Could not load the user" });
    }
  }

  load();
  return () => controller.abort();
}, [userId]);
```

An `AbortController` is like a stop button. `fetch` receives its `signal`, and `abort()` presses the button. `fetch` then fails with an error, so we check `aborted` and don't show it to the user.

## Is this really the best way?

Look at how much code we need for one request. And still missing are caching, repeating after an error, and sharing data between components.

**In real projects, use a library.** Module 8 teaches **TanStack Query**, which reduces all of this to a few lines:

```tsx
const { data, isPending, error } = useQuery({
  queryKey: ["user", userId],
  queryFn: () => fetchUser(userId),
});
```

You should still understand the pattern in this lesson. You will find it in many existing projects, often with the race condition inside.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `useEffect(async () => ...)` | Create an async function inside the effect |
| No protection against late answers | `isCurrent` or `AbortController` |
| No error state | Without it, the page says "Loading..." forever |
| Loading after a **click** with an effect | Load it directly in the event handler |

## Exercises

**Exercise 1.** Why is `isCurrent` declared inside the effect and not with `useState`?

**Exercise 2 (coding).** Write a search that waits until the user stops typing for 500 ms before it "searches". This is called **debouncing**.

**Exercise 3.** What happens without `[userId]` at the end of the effect?

## Solutions

**Exercise 1.** Each run needs its own variable, so that old and new requests don't influence each other. A state would be shared, and changing it would cause extra renders.

**Exercise 2**

```tsx
// src/DebouncedSearch.tsx
import { useEffect, useState } from "react";

function DebouncedSearch() {
  const [text, setText] = useState("");
  const [searchText, setSearchText] = useState("");

  useEffect(() => {
    const timerId = setTimeout(() => setSearchText(text), 500);
    return () => clearTimeout(timerId);
  }, [text]);

  return (
    <div>
      <label>
        Search <input value={text} onChange={(event) => setText(event.target.value)} />
      </label>
      <p>Searching for: {searchText === "" ? "nothing" : `"${searchText}"`}</p>
    </div>
  );
}

export default DebouncedSearch;
```

<LiveDemo name="l61-2/DebouncedSearch" />

Every key press stops the old timer and starts a new one. Only the last one finishes. This saves many requests.

**Exercise 3.** The effect runs after every render. Each answer changes the state, which causes a render, which starts a new request: an endless loop of requests.
