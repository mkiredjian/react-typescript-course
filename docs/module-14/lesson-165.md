# Lesson 165: Project 4, the customer table

Module 14, Project 4. The goal is a table that also works with 60,000 customers: with search, filter, sorting and pages, all in the address.

<DemoFrame name="l165-1/TableDemo" sizes fixedHeight minHeight="640" />

You are logged in as Carla. Change the filters, and look at the address at the bottom.

## 1. The address is the state

```text
/customers?q=anna&status=active&sort=-createdAt&page=2
```

We have built this in Lesson 87 and in Project 3. The advantages again: a reload keeps everything, the Back button works, and "Look at this list" is a link.

```ts
// src/features/customers/listParams.ts
import { z } from "zod";

const listSchema = z.object({
  q: z.string().trim().max(100).catch(""),
  status: z.enum(["all", "active", "paused"]).catch("all"),
  sort: z.enum(["name", "-name", "createdAt", "-createdAt"]).catch("name"),
  page: z.coerce.number().int().min(1).catch(1),
});

export type ListParams = z.infer<typeof listSchema>;
export type SortKey = "name" | "createdAt";

const defaults = listSchema.parse({});

export function readParams(search: URLSearchParams): ListParams {
  return listSchema.parse(Object.fromEntries(search));
}

/** Only values that are different from the default. So the address stays short. */
export function writeParams(params: ListParams): URLSearchParams {
  const search = new URLSearchParams();
  for (const key of ["q", "status", "sort", "page"] as const) {
    if (params[key] !== defaults[key]) search.set(key, String(params[key]));
  }
  return search;
}

/** A new filter always begins at page 1. */
export function changeParams(params: ListParams, change: Partial<ListParams>): ListParams {
  return { ...params, page: 1, ...change };
}

export function toggleSort(current: ListParams["sort"], key: SortKey): ListParams["sort"] {
  return current === key ? `-${key}` : key;
}
```

`changeParams` prevents a classic bug: you are on page 7, enter a search, and the list is empty, because there are only 2 pages now. `page: 1` stands **before** `...change`, so a change of the page itself still works.

## 2. Customers and requests

```ts
// src/features/customers/customer.ts
import { z } from "zod";

export const plans = ["basic", "pro", "business"] as const;
export const statuses = ["active", "paused"] as const;

export const customerInputSchema = z.object({
  name: z.string().trim().min(2, "Please enter at least 2 characters").max(80),
  email: z.email("Please enter an email address like name@mail.com"),
  plan: z.enum(plans),
  status: z.enum(statuses),
});
export type CustomerInput = z.infer<typeof customerInputSchema>;

export const customerSchema = customerInputSchema.extend({
  id: z.string(),
  createdAt: z.string(),
  version: z.number(),
});
export type Customer = z.infer<typeof customerSchema>;
```

`customerSchema` contains everything from `customerInputSchema`, and three more fields that the server decides. The same idea as in Lesson 156.

```ts
// src/features/customers/customersApi.ts
import { z } from "zod";
import { nothing, request } from "../../lib/http";
import { customerSchema } from "./customer";
import type { CustomerInput } from "./customer";
import { writeParams } from "./listParams";
import type { ListParams } from "./listParams";

const pageSchema = z.object({
  items: z.array(customerSchema),
  total: z.number(),
  page: z.number(),
  pageCount: z.number(),
});

const pathOf = (id: string) => `/customers/${encodeURIComponent(id)}`;

export const fetchCustomers = (params: ListParams, signal: AbortSignal) =>
  request(pageSchema, `/customers?${writeParams(params)}`, { signal });

export const fetchCustomer = (id: string) => request(customerSchema, pathOf(id));

export const createCustomer = (input: CustomerInput) =>
  request(customerSchema, "/customers", { method: "POST", body: input });

export const updateCustomer = (id: string, version: number, input: CustomerInput) =>
  request(customerSchema, pathOf(id), { method: "PUT", body: { ...input, version } });

export const deleteCustomer = (id: string) => request(nothing, pathOf(id), { method: "DELETE" });
```

```ts
// src/features/customers/useCustomers.ts
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { fetchCustomers } from "./customersApi";
import type { ListParams } from "./listParams";

export function useCustomers(params: ListParams) {
  return useQuery({
    queryKey: ["customers", params],
    queryFn: ({ signal }) => fetchCustomers(params, signal),
    placeholderData: keepPreviousData,
  });
}
```

- The **whole** object `params` is in the key. Each combination has its own place in the cache. If you go back to page 1, it is there immediately.
- **`keepPreviousData`**: while page 2 is loading, page 1 stays visible. Without it, the table would disappear at each click, and the page would jump.
- **`signal`** cancels old requests when the user types fast.

## 3. The search field

```tsx
// src/ui/SearchField.tsx
import { useEffect, useRef } from "react";
import Field from "./Field";

type Props = { label: string; value: string; onSearch: (text: string) => void };

/** Reports the text when the user stops typing for a moment. */
function SearchField({ label, value, onSearch }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const onSearchRef = useRef(onSearch);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    onSearchRef.current = onSearch;
  });

  // The value has changed from outside, for example with the Back button
  useEffect(() => {
    const input = inputRef.current;
    if (input && input !== document.activeElement) input.value = value;
  }, [value]);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  function handleChange(text: string) {
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => onSearchRef.current(text), 300);
  }

  return (
    <Field label={label}>
      {(control) => (
        <input
          {...control}
          ref={inputRef}
          type="search"
          defaultValue={value}
          onChange={(event) => handleChange(event.target.value)}
        />
      )}
    </Field>
  );
}

export default SearchField;
```

This small component contains several lessons from the course:

1. **`defaultValue` instead of `value`.** React Router changes the address with a small delay. A controlled field that is connected to the address would lose letters (Lesson 87).
2. **300 ms of waiting.** Otherwise "anna" would send four requests.
3. **`onSearchRef`** always contains the newest function. When the timer ends, the filter may have changed in the meantime. The old function would bring back the old filter (a stale closure).
4. **The second effect** takes over a value from outside, but only if the user isn't typing at the moment.

## 4. The table

```tsx
// src/features/customers/CustomerTable.tsx
import type { ReactNode } from "react";
import { formatDate } from "../../lib/dates";
import type { Customer } from "./customer";
import { toggleSort } from "./listParams";
import type { ListParams, SortKey } from "./listParams";

type Props = {
  customers: Customer[];
  sort: ListParams["sort"];
  onSort: (sort: ListParams["sort"]) => void;
  renderActions?: (customer: Customer) => ReactNode;
};

function CustomerTable({ customers, sort, onSort, renderActions }: Props) {
  function sortHeader(key: SortKey, text: string) {
    const direction = sort === key ? "ascending" : sort === `-${key}` ? "descending" : undefined;
    return (
      <th scope="col" aria-sort={direction} className="p-3">
        <button
          type="button"
          onClick={() => onSort(toggleSort(sort, key))}
          className="cursor-pointer font-semibold underline decoration-dotted underline-offset-4"
        >
          {text} <span aria-hidden>{direction && (direction === "ascending" ? "▲" : "▼")}</span>
        </button>
      </th>
    );
  }

  return (
    <div
      role="region"
      aria-label="Customer table"
      tabIndex={0}
      className="overflow-x-auto rounded-lg border border-line bg-white"
    >
      <table className="w-full min-w-[44rem] text-left">
        <thead className="border-b border-line bg-slate-100">
          <tr>
            {sortHeader("name", "Name")}
            <th scope="col" className="p-3">
              Plan
            </th>
            <th scope="col" className="p-3">
              Status
            </th>
            {sortHeader("createdAt", "Since")}
            {renderActions && (
              <th scope="col" className="p-3">
                Actions
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {customers.map((customer) => (
            <tr key={customer.id} className="border-b border-line last:border-0">
              <th scope="row" className="p-3 font-normal">
                <span className="font-medium">{customer.name}</span>
                <br />
                <span className="text-sm text-ink-soft">{customer.email}</span>
              </th>
              <td className="p-3">{customer.plan}</td>
              <td className="p-3">
                <span
                  className={`rounded-full px-2 py-1 text-sm ${customer.status === "active" ? "bg-green-100 text-green-900" : "bg-amber-100 text-amber-900"}`}
                >
                  {customer.status}
                </span>
              </td>
              <td className="p-3 whitespace-nowrap">{formatDate(customer.createdAt)}</td>
              {renderActions && <td className="p-3">{renderActions(customer)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default CustomerTable;
```

**For all users:**

- `scope="col"` and `scope="row"` connect each cell with its headings. A screen reader says "Anna Sommer, Status, active".
- **`aria-sort`** says how the table is sorted. The arrow alone isn't enough.
- The heading is a **button**. A click on `<th>` wouldn't work with the keyboard.
- On a phone, only the table scrolls to the side, not the whole page. `tabIndex={0}` makes this possible with the arrow keys too.
- The status is a **word**, and not only a color.

**Why no table library?** TanStack Table is excellent if you need columns that can be moved, grouped or hidden. For our table, it would be more code, not less.

## 5. The page

```tsx
// src/features/customers/CustomersPage.tsx
import { useSearchParams } from "react-router";
import Button from "../../ui/Button";
import Field from "../../ui/Field";
import Pagination from "../../ui/Pagination";
import SearchField from "../../ui/SearchField";
import CustomerTable from "./CustomerTable";
import { changeParams, readParams, writeParams } from "./listParams";
import type { ListParams } from "./listParams";
import { useCustomers } from "./useCustomers";

function CustomersPage() {
  const [search, setSearch] = useSearchParams();
  const params = readParams(search);
  const { data, isError, isPlaceholderData, refetch } = useCustomers(params);

  function change(values: Partial<ListParams>, options?: { replace: boolean }) {
    setSearch(writeParams(changeParams(params, values)), options);
  }

  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Customers</h1>
      <div className="mb-4 grid gap-4 sm:grid-cols-[1fr_12rem]">
        <SearchField
          label="Search"
          value={params.q}
          onSearch={(q) => change({ q }, { replace: true })}
        />
        <Field label="Status">
          {(control) => (
            <select
              {...control}
              value={params.status}
              onChange={(event) => change({ status: event.target.value as ListParams["status"] })}
            >
              <option value="all">All</option>
              <option value="active">Active</option>
              <option value="paused">Paused</option>
            </select>
          )}
        </Field>
      </div>

      {isError && (
        <div role="alert" className="mb-4">
          <p className="mb-2">The customers could not be loaded.</p>
          <Button onClick={() => refetch()}>Try again</Button>
        </div>
      )}
      {!data && !isError && <p>Loading...</p>}
      {data && (
        <div className={isPlaceholderData ? "opacity-60" : ""} aria-busy={isPlaceholderData}>
          <p role="status" className="mb-2 text-ink-soft">
            {data.total === 1 ? "1 customer" : `${data.total} customers`}
          </p>
          {data.total > 0 && (
            <CustomerTable
              customers={data.items}
              sort={params.sort}
              onSort={(sort) => change({ sort })}
            />
          )}
          <div className="mt-4">
            <Pagination
              page={data.page}
              pageCount={data.pageCount}
              onChange={(page) => change({ page })}
            />
          </div>
        </div>
      )}
    </>
  );
}

export default CustomersPage;
```

- **`replace: true`** only for the search. Otherwise the Back button would go through every pause while typing. For filters and pages, a step back is useful.
- **`data.page`** comes from the server, and not from the address. If somebody opens `?page=999`, the server sends the last page, and "Page 7 of 7" is right.
- **`role="status"`**: after a search, a screen reader reads "3 customers".

## 6. Connect it

```ts
// src/features/customers/index.ts
export { default as CustomersPage } from "./CustomersPage";
```

In `App.tsx`, the page is loaded only when it is needed:

```tsx
// src/app/App.tsx
import { Suspense, lazy } from "react";
import { Route, Routes } from "react-router";
import { LoginPage, LogoutPage, RequirePermission, RequireUser } from "../features/users";
import Layout from "./Layout";

const CustomersPage = lazy(async () => {
  const { CustomersPage } = await import("../features/customers");
  return { default: CustomersPage };
});

function App() {
  return (
    <Suspense fallback={<p className="p-6">Loading...</p>}>
      <Routes>
        <Route path="login" element={<LoginPage />} />
        <Route path="logout" element={<LogoutPage />} />
        <Route element={<RequireUser />}>
          <Route element={<Layout />}>
            <Route index element={<h1 className="text-2xl font-bold">Overview</h1>} />
            <Route path="customers" element={<CustomersPage />} />
            <Route element={<RequirePermission permission="team:manage" />}>
              <Route path="team" element={<h1 className="text-2xl font-bold">Team</h1>} />
            </Route>
            <Route path="*" element={<p>This page doesn't exist.</p>} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  );
}

export default App;
```

::: details The start file of the demo on this page

```tsx
// src/TableDemo.tsx
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, useLocation } from "react-router";
import App from "./app/App";
import { createQueryClient } from "./app/queryClient";
import { startDemoApi } from "./mocks/demo";
import "./index.css";

startDemoApi("u3"); // Carla is logged in
const queryClient = createQueryClient();

function AddressLine() {
  const { pathname, search } = useLocation();
  return <p className="bg-slate-200 p-2 font-mono text-sm break-all">{pathname + search}</p>;
}

function TableDemo() {
  return (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={["/customers"]}>
        <App />
        <AddressLine />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

export default TableDemo;
```

:::

## 7. Tests

```ts
// src/features/customers/listParams.test.ts
import { expect, it } from "vitest";
import { changeParams, readParams, toggleSort, writeParams } from "./listParams";

const read = (text: string) => readParams(new URLSearchParams(text));

it("reads the address, and ignores nonsense", () => {
  expect(read("q=anna&status=paused&sort=-name&page=3")).toEqual({
    q: "anna",
    status: "paused",
    sort: "-name",
    page: 3,
  });
  expect(read("status=x&sort=password&page=-1")).toEqual(read(""));
});

it("writes only what is different from the default", () => {
  expect(writeParams(read("")).toString()).toBe("");
  expect(writeParams(read("q=a&page=2")).toString()).toBe("q=a&page=2");
});

it("starts at page 1 after a new filter", () => {
  const params = read("page=7");
  expect(changeParams(params, { q: "a" }).page).toBe(1);
  expect(changeParams(params, { page: 8 }).page).toBe(8);
});

it("changes the direction at the second click", () => {
  expect(toggleSort("createdAt", "name")).toBe("name");
  expect(toggleSort("name", "name")).toBe("-name");
  expect(toggleSort("-name", "name")).toBe("name");
});
```

```tsx
// src/features/customers/CustomersPage.test.tsx
import { screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { openApp } from "../../mocks/openApp";

it("searches, and shows the number", async () => {
  const { user } = openApp("/customers", "carla");
  expect(await screen.findByText("53 customers")).toBeVisible();
  expect(screen.getAllByRole("rowheader")).toHaveLength(8);

  await user.type(screen.getByLabelText("Search"), "gayane");
  expect(await screen.findByText("6 customers")).toBeVisible();
});

it("sorts by date, and says it to a screen reader", async () => {
  const { user } = openApp("/customers", "carla");
  await user.click(await screen.findByRole("button", { name: "Since" }));
  await user.click(screen.getByRole("button", { name: "Since" }));

  await vi.waitFor(() =>
    expect(screen.getAllByRole("rowheader")[0]).toHaveTextContent("anna.sommer1@example.com"),
  );
  expect(screen.getByRole("columnheader", { name: "Since" })).toHaveAttribute(
    "aria-sort",
    "descending",
  );
});

it("turns pages, and goes back to page 1 with a new filter", async () => {
  const { user } = openApp("/customers?page=2", "carla");
  const pages = within(await screen.findByRole("navigation", { name: "Pages" }));
  await user.click(pages.getByRole("button", { name: "Next" }));
  expect(await screen.findByText("Page 3 of 7")).toBeVisible();

  await user.selectOptions(screen.getByLabelText("Status"), "Paused");
  expect(await screen.findByText("8 customers")).toBeVisible();
  expect(screen.queryByText(/Page 3/)).not.toBeInTheDocument();
});

it("shows the last page if the number is too high", async () => {
  openApp("/customers?page=999", "carla");
  expect(await screen.findByText("Page 7 of 7")).toBeVisible();
});

it("goes to the login when the session has ended", async () => {
  const { user, session } = openApp("/customers", "carla");
  await screen.findByText("53 customers");
  session.userId = null;

  await user.click(screen.getByRole("button", { name: "Next" }));
  expect(await screen.findByRole("heading", { name: "Log in" })).toBeVisible();
});
```

The last test checks the central rule from Lesson 164: any request with 401 leads to the login.

## Common bugs

| Problem | Cause |
| --- | --- |
| Empty list after a search on page 7 | The page isn't set back to 1 |
| The table disappears at each click | `keepPreviousData` is missing |
| Letters are lost while typing | A controlled field that is bound to the address |
| The filter jumps back after typing | The timer uses an old function |
| The whole page scrolls to the side on a phone | `min-w-0` or `overflow-x-auto` is missing |

## Exercises

**Exercise 1.** Add a filter for the plan. Which files change?

**Exercise 2.** Why isn't the list sorted in the browser with `toSorted`?

**Exercise 3.** Load the next page in advance, so that "Next" works immediately. Hint: `queryClient.prefetchQuery`.

## Solutions

**Exercise 1.** `listParams.ts` (schema, and the list of keys in `writeParams`), `CustomersPage.tsx` (another `<select>`), and the server.

**Exercise 2.** The browser knows only 8 customers. It would sort only this page, and "A" could be on page 5.

**Exercise 3.** In `CustomersPage`, after the data has arrived:

```tsx
const queryClient = useQueryClient();
const nextParams = changeParams(params, { page: params.page + 1 });

useEffect(() => {
  if (data && data.page < data.pageCount) {
    queryClient.prefetchQuery({
      queryKey: ["customers", nextParams],
      queryFn: ({ signal }) => fetchCustomers(nextParams, signal),
    });
  }
});
```

`prefetchQuery` does nothing if the data is already there and still fresh, so the effect may run often. Put the key and the function together into `queryOptions`, so that they aren't written twice.
