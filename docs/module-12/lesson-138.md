# Lesson 138: Testing screens that load data

Module 12, Chapter 2. The goal is to test complete pages: loading, errors, sending, and everything that a slow server can do.

## Where should we cut?

The page needs a server, and in a test there is none. You can replace it in three places:

| Replaced | Problem |
| --- | --- |
| The hook `useQuery` | The loading, the address and the error handling are not tested |
| The function `fetch` | You have to imitate `Response` yourself |
| **The network** | Nothing. Your code runs completely |

**MSW** (Mock Service Worker) works on the level of the network. Your app sends a real request, and MSW answers. You know it from Lesson 103. Now we organize it for a whole project.

## The pages of the ticket shop

```ts
// src/events.ts
import { z } from "zod";

const eventSchema = z.object({
  id: z.string(),
  title: z.string(),
  ticketPrice: z.number(),
  available: z.number(),
});

export type ConcertEvent = z.infer<typeof eventSchema>;

const orderSchema = z.object({ orderNumber: z.string() });

async function send(path: string, init?: RequestInit): Promise<unknown> {
  const response = await fetch(path, init);
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const problem = z.object({ message: z.string() }).safeParse(body);
    throw new Error(problem.data?.message ?? "Something went wrong. Please try again.");
  }
  return body;
}

export async function fetchEvents(signal: AbortSignal): Promise<ConcertEvent[]> {
  return z.array(eventSchema).parse(await send("/api/events", { signal }));
}

export async function buyTickets(order: { eventId: string; quantity: number; isStudent: boolean }) {
  const body = await send("/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(order),
  });
  return orderSchema.parse(body);
}
```

```ts
// src/useEvents.ts
import { useQuery } from "@tanstack/react-query";
import { fetchEvents } from "./events";

export function useEvents() {
  return useQuery({ queryKey: ["events"], queryFn: ({ signal }) => fetchEvents(signal) });
}
```

```tsx
// src/EventsPage.tsx
import { useState } from "react";
import { Link } from "react-router";
import FavoriteButton from "./FavoriteButton";
import { useFavorites } from "./FavoritesProvider";
import { formatMoney } from "./money";
import { getStatus } from "./status";
import { useEvents } from "./useEvents";

function EventsPage() {
  const { data: events, isError, refetch } = useEvents();
  const { ids } = useFavorites();
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  if (isError) {
    return (
      <div role="alert">
        <p>The concerts could not be loaded.</p>
        <button type="button" onClick={() => refetch()}>
          Try again
        </button>
      </div>
    );
  }
  if (!events) return <p>Loading...</p>;

  const visible = onlyFavorites ? events.filter((event) => ids.has(event.id)) : events;

  return (
    <>
      <h1>Concerts</h1>
      <label>
        <input
          type="checkbox"
          checked={onlyFavorites}
          onChange={(event) => setOnlyFavorites(event.target.checked)}
        />{" "}
        Only my favorites
      </label>
      {visible.length === 0 ? (
        <p>No concerts here yet.</p>
      ) : (
        <ul className="events">
          {visible.map((event) => (
            <li key={event.id}>
              <span>
                <Link to={`/events/${event.id}`}>{event.title}</Link>
                <br />
                {formatMoney(event.ticketPrice)}, {getStatus(event.available)}
              </span>
              <FavoriteButton id={event.id} title={event.title} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default EventsPage;
```

```tsx
// src/EventPage.tsx
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "react-router";
import TicketPicker from "./TicketPicker";
import { buyTickets } from "./events";
import type { ConcertEvent } from "./events";
import { formatTime, useCountdown } from "./useCountdown";
import { useEvents } from "./useEvents";

const HOLD_SECONDS = 600;

function BuyTickets({ event }: { event: ConcertEvent }) {
  const [isExpired, setIsExpired] = useState(false);
  const left = useCountdown(HOLD_SECONDS, () => setIsExpired(true));
  const queryClient = useQueryClient();
  const purchase = useMutation({
    mutationFn: buyTickets,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["events"] }),
  });

  if (purchase.isSuccess) {
    return <p role="status">Thank you! Your order number is {purchase.data.orderNumber}.</p>;
  }
  if (isExpired) return <p role="alert">Your time is over. Please choose the concert again.</p>;

  return (
    <>
      <p>Your tickets are reserved for {formatTime(left)}</p>
      <TicketPicker
        ticketPrice={event.ticketPrice}
        available={event.available}
        isBusy={purchase.isPending}
        onBuy={(choice) => purchase.mutate({ eventId: event.id, ...choice })}
      />
      {purchase.isError && <p role="alert">{purchase.error.message}</p>}
    </>
  );
}

function EventPage() {
  const { id } = useParams();
  const { data: events, isError } = useEvents();
  const event = events?.find((item) => item.id === id);

  return (
    <>
      <p>
        <Link to="/">All concerts</Link>
      </p>
      {isError && !events && <p role="alert">The concert could not be loaded.</p>}
      {!isError && !events && <p>Loading...</p>}
      {events && !event && <p role="alert">This concert doesn't exist.</p>}
      {event && (
        <>
          <h1>{event.title}</h1>
          <BuyTickets key={event.id} event={event} />
        </>
      )}
    </>
  );
}

export default EventPage;
```

```tsx
// src/App.tsx
import { Route, Routes } from "react-router";
import EventPage from "./EventPage";
import EventsPage from "./EventsPage";
import { FavoritesProvider } from "./FavoritesProvider";

function App() {
  return (
    <FavoritesProvider>
      <main>
        <Routes>
          <Route path="/" element={<EventsPage />} />
          <Route path="/events/:id" element={<EventPage />} />
          <Route path="*" element={<p>Page not found</p>} />
        </Routes>
      </main>
    </FavoritesProvider>
  );
}

export default App;
```

`BrowserRouter` and `QueryClientProvider` are in `main.tsx`, not in `App`. So a test can choose its own.

<DemoFrame name="l138-1/TicketDemo" sizes minHeight="420" />

::: details The code of this demo: a false server in the browser

```tsx
// src/TicketDemo.tsx
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import App from "./App";
import "./app.css";

const events = [
  { id: "1", title: "Night of Jazz", ticketPrice: 4500, available: 40 },
  { id: "2", title: "Rock at the Lake", ticketPrice: 6200, available: 3 },
  { id: "3", title: "Piano Evening", ticketPrice: 2800, available: 0 },
];
let nextOrder = 1001;

// This page has its own window, so nothing else is changed
window.fetch = async (input, init) => {
  await new Promise((resolve) => setTimeout(resolve, 500));
  if (String(input) !== "/api/orders") return Response.json(events);

  const order = JSON.parse(String(init?.body));
  const event = events.find((item) => item.id === order.eventId);
  if (!event || event.available < order.quantity) {
    return Response.json({ message: "There are not enough tickets left." }, { status: 409 });
  }
  event.available -= order.quantity;
  return Response.json({ orderNumber: String(nextOrder++) }, { status: 201 });
};

const queryClient = new QueryClient();

function TicketDemo() {
  return (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <App />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

export default TicketDemo;
```

```css
/* src/app.css */
body {
  margin: 0;
  color: #222;
  background: #fff;
  font-family: system-ui, sans-serif;
  line-height: 1.6;
}

main {
  max-width: 32rem;
  margin: 0 auto;
  padding: 1rem;
}

h1 {
  font-size: 1.6rem;
}

a {
  color: #1d4ed8;
  text-decoration: underline;
}

button {
  min-width: 2.75rem;
  min-height: 2.75rem;
  padding: 0.25rem 0.9rem;
  border: 1px solid #767676;
  border-radius: 0.5rem;
  background: #fff;
  color: inherit;
  font: inherit;
  cursor: pointer;
}

button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.events {
  padding: 0;
  list-style: none;
}

.events li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.75rem 0;
  border-bottom: 1px solid #ddd;
}
```

:::

## The false server for all tests

```powershell
npm install --save-dev msw
```

```ts
// src/test/server.ts
import { HttpResponse, http } from "msw/http";
import { setupServer } from "msw/node";
import type { ConcertEvent } from "../events";

export const jazz: ConcertEvent = {
  id: "1",
  title: "Night of Jazz",
  ticketPrice: 4500,
  available: 40,
};
export const piano: ConcertEvent = {
  id: "2",
  title: "Piano Evening",
  ticketPrice: 2800,
  available: 0,
};

export const server = setupServer(
  http.get("/api/events", () => HttpResponse.json([jazz, piano])),
  http.post("/api/orders", () => HttpResponse.json({ orderNumber: "1001" }, { status: 201 })),
);
```

These are the answers of a **good day**. A single test changes only what it needs.

```ts
// src/setupTests.ts
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll } from "vitest";
import { server } from "./test/server";

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => server.close());
```

- **`onUnhandledFrame: "error"`**: a request that nobody answers makes the test fail. In MSW 2, this option was called `onUnhandledRequest`.
- **`resetHandlers`** removes the changes of a single test.

## One helper for all providers

```tsx
// src/test/renderApp.tsx
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import App from "../App";

export function renderApp(address = "/") {
  const user = userEvent.setup();
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[address]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return user;
}
```

- **A new `QueryClient` for each test.** Otherwise the second test would find the data of the first one in the cache.
- **`retry: false`.** Normally, TanStack Query tries three more times, with pauses. A test for an error would wait for 7 seconds.

## The tests

```tsx
// src/App.test.tsx
import { act, screen, within } from "@testing-library/react";
import { delay } from "msw";
import { HttpResponse, http } from "msw/http";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderApp } from "./test/renderApp";
import { jazz, server } from "./test/server";

describe("list of concerts", () => {
  it("shows all concerts with price and status", async () => {
    renderApp();
    expect(screen.getByText("Loading...")).toBeVisible();

    const items = await screen.findAllByRole("listitem");

    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent("Night of Jazz€45.00, Available");
    expect(items[1]).toHaveTextContent("Piano Evening€28.00, Sold out");
  });

  it("offers a second try after an error", async () => {
    server.use(
      http.get("/api/events", () => new HttpResponse(null, { status: 500 }), { once: true }),
    );
    const user = renderApp();

    expect(await screen.findByRole("alert")).toHaveTextContent("could not be loaded");
    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByRole("link", { name: "Night of Jazz" })).toBeVisible();
  });

  it("shows only the favorites", async () => {
    const user = renderApp();
    await user.click(await screen.findByRole("button", { name: "Favorite: Piano Evening" }));

    await user.click(screen.getByRole("checkbox", { name: "Only my favorites" }));

    const list = within(screen.getByRole("list"));
    expect(list.getByRole("link", { name: "Piano Evening" })).toBeVisible();
    expect(list.queryByRole("link", { name: "Night of Jazz" })).not.toBeInTheDocument();
  });
});

describe("buying tickets", () => {
  it("goes from the list to the order number", async () => {
    let sent: unknown;
    server.use(
      http.post("/api/orders", async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json({ orderNumber: "2002" }, { status: 201 });
      }),
    );
    const user = renderApp();

    await user.click(await screen.findByRole("link", { name: "Night of Jazz" }));
    await user.click(screen.getByRole("button", { name: "One ticket more" }));
    await user.click(screen.getByRole("button", { name: "Buy" }));

    expect(await screen.findByRole("status")).toHaveTextContent("2002");
    expect(sent).toEqual({ eventId: "1", quantity: 2, isStudent: false });
  });

  it("explains that somebody else was faster", async () => {
    server.use(
      http.post("/api/orders", () =>
        HttpResponse.json({ message: "There are not enough tickets left." }, { status: 409 }),
      ),
    );
    const user = renderApp("/events/1");
    await user.click(await screen.findByRole("button", { name: "Buy" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("not enough tickets");
    expect(screen.getByRole("button", { name: "Buy" })).toBeEnabled();
  });

  it("buys only once after a double click", async () => {
    let orders = 0;
    server.use(
      http.post("/api/orders", async () => {
        orders++;
        await delay(50);
        return HttpResponse.json({ orderNumber: "1001" }, { status: 201 });
      }),
    );
    const user = renderApp("/events/1");
    await user.dblClick(await screen.findByRole("button", { name: "Buy" }));

    await screen.findByRole("status");
    expect(orders).toBe(1);
  });

  it("knows only existing concerts", async () => {
    renderApp("/events/99");

    expect(await screen.findByRole("alert")).toHaveTextContent("doesn't exist");
  });
});

describe("reservation", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("ends after 10 minutes", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "Date"] });
    renderApp(`/events/${jazz.id}`);
    expect(await screen.findByText("Your tickets are reserved for 10:00")).toBeVisible();

    act(() => {
      vi.advanceTimersByTime(600_000);
    });

    expect(screen.getByRole("alert")).toHaveTextContent("Your time is over");
    expect(screen.queryByRole("button", { name: "Buy" })).not.toBeInTheDocument();
  });
});
```

**What is new:**

1. **`findBy...`** waits until the element appears. It is the most important tool for asynchronous screens. You never need `sleep`.
2. **`{ once: true }`** answers only the first request with an error. The second one gets the normal answer again.
3. **`within(list)`** searches only inside the list. It is useful if the same text is in several places.
4. **`sent`** keeps what the app really sent. Many bugs hide here: a wrong field name, or a text instead of a number.
5. **The double click** is a real problem. Without `isBusy`, the customer pays twice. Remove `isBusy` from `EventPage.tsx`, and you see that this test becomes red: `expected 2 to be 1`.
6. **`toFake`** stops only `setInterval` and `Date`. If the clock stood still completely, `findBy` and MSW would wait forever, because they use `setTimeout`.

Result of the whole project:

```text
 Test Files  9 passed (9)
      Tests  42 passed (42)
```

## Waiting correctly

| You wait for | Use |
| --- | --- |
| Something appears | `await screen.findByRole(...)` |
| Something disappears | `await waitForElementToBeRemoved(() => screen.queryByText("Loading..."))` |
| Something else becomes true | `await waitFor(() => expect(orders).toBe(1))` |

`waitFor` repeats the function until it doesn't throw anymore. So put only **checks** into it, never a click. The click would happen several times.

## Which tests does a page need?

Go through this list. Most forgotten cases are here:

1. The data arrives.
2. The data is empty.
3. The server reports an error. Can the user continue?
4. The most important action works, and it sends the right thing.
5. The server refuses the action.
6. The user is impatient: double click, going back.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `getBy` directly after `render` for loaded data | `await findBy` |
| All tests share one `QueryClient` | Create it in the helper |
| The false server checks nothing, and the test doesn't either | Keep the request and compare it |
| `waitFor(() => user.click(...))` | Wait first, then click |
| The false data has another form than the real data | Use the type of the app, as in `jazz: ConcertEvent` |

The last point has a limit: if the real server changes, these tests stay green. That is what end-to-end tests are for (Lesson 140).

## Exercises

**Exercise 1.** Write the test for an empty list of concerts.

**Exercise 2.** The server sends `ticketPrice: "45"` as a text. What does the user see? Write the test.

**Exercise 3.** Why does the first test check `Loading...` with `getByText`, and the list with `findAllByRole`?

## Solutions

**Exercise 1.**

```tsx
it("says when there are no concerts", async () => {
  server.use(http.get("/api/events", () => HttpResponse.json([])));
  renderApp();

  expect(await screen.findByText("No concerts here yet.")).toBeVisible();
});
```

**Exercise 2.** Zod refuses the answer, so the query fails, and the user sees the message with "Try again":

```tsx
it("refuses wrong data from the server", async () => {
  server.use(http.get("/api/events", () => HttpResponse.json([{ ...jazz, ticketPrice: "45" }])));
  renderApp();

  expect(await screen.findByRole("alert")).toHaveTextContent("could not be loaded");
});
```

**Exercise 3.** "Loading..." is there immediately after `render`. The list comes later, after the answer.
