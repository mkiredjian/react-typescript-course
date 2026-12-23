# Lesson 166: Project 4, create, edit and delete

Module 14, Project 4. The goal is to change data safely: with a form, with messages from the server, and without destroying the work of a colleague.

<DemoFrame name="l166-1/CrudDemo" sizes fixedHeight minHeight="640" />

You are Anna, an admin. Create a customer, edit one, and delete one. Then try the conflict: click the link at the top, open the **first** customer with "Edit" at once, wait until the message appears, and save.

## 1. The plan

**CRUD** means Create, Read, Update, Delete. "Read" is finished. For the others, we need:

| Part | Task |
| --- | --- |
| `CustomerDialog` | One form for creating **and** editing |
| `DeleteDialog` | Asks before deleting |
| `CustomersPage` | Knows which dialog is open |
| `CustomersRoute` in `app` | Says what this user may do |

Which dialog is open? With three booleans, two could be open at once. One value is better:

```ts
type OpenDialog =
  | { type: "create" }
  | { type: "edit"; customer: Customer }
  | { type: "delete"; customer: Customer }
  | null;
```

## 2. The form

```tsx
// src/features/customers/CustomerDialog.tsx
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { ApiError, getErrorText } from "../../lib/http";
import Button from "../../ui/Button";
import Dialog from "../../ui/Dialog";
import Field from "../../ui/Field";
import { showToast } from "../../ui/toasts";
import { customerInputSchema, plans, statuses } from "./customer";
import type { Customer, CustomerInput } from "./customer";
import { createCustomer, fetchCustomer, updateCustomer } from "./customersApi";

const emptyCustomer: CustomerInput = { name: "", email: "", plan: "basic", status: "active" };

type Props = { customer?: Customer; onClose: () => void };

function CustomerDialog({ customer, onClose }: Props) {
  const queryClient = useQueryClient();
  const [version, setVersion] = useState(customer?.version ?? 0);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(customerInputSchema),
    mode: "onTouched",
    defaultValues: customer ?? emptyCustomer,
  });

  const save = useMutation({
    mutationFn: (input: CustomerInput) =>
      customer ? updateCustomer(customer.id, version, input) : createCustomer(input),
    onSuccess: async (saved) => {
      await queryClient.invalidateQueries({ queryKey: ["customers"] });
      void queryClient.invalidateQueries({ queryKey: ["stats"] });
      showToast(`${saved.name} was saved`);
      onClose();
    },
    onError: (error) => {
      if (!(error instanceof ApiError)) return;
      for (const field of ["name", "email", "plan", "status"] as const) {
        const message = error.fieldErrors[field];
        if (message) setError(field, { message }, { shouldFocus: true });
      }
    },
  });

  const loadNewest = useMutation({
    mutationFn: fetchCustomer,
    onSuccess: (newest) => {
      setVersion(newest.version);
      reset(newest);
      save.reset();
    },
  });

  const isConflict = save.error instanceof ApiError && save.error.status === 409;

  return (
    <Dialog title={customer ? `Edit ${customer.name}` : "New customer"} onClose={onClose}>
      <form
        onSubmit={(event) => handleSubmit((input) => save.mutate(input))(event)}
        noValidate
        className="grid gap-4"
      >
        <Field label="Name" error={errors.name?.message}>
          {(control) => <input {...control} {...register("name")} autoComplete="off" />}
        </Field>
        <Field label="Email" error={errors.email?.message}>
          {(control) => (
            <input {...control} {...register("email")} type="email" autoComplete="off" />
          )}
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Plan" error={errors.plan?.message}>
            {(control) => (
              <select {...control} {...register("plan")}>
                {plans.map((plan) => (
                  <option key={plan}>{plan}</option>
                ))}
              </select>
            )}
          </Field>
          <Field label="State" error={errors.status?.message}>
            {(control) => (
              <select {...control} {...register("status")}>
                {statuses.map((status) => (
                  <option key={status}>{status}</option>
                ))}
              </select>
            )}
          </Field>
        </div>

        {save.isError && (
          <div role="alert" className="rounded-lg bg-red-50 p-3 text-red-900">
            <p>{getErrorText(save.error)}</p>
            {isConflict && customer && (
              <Button
                className="mt-2"
                disabled={loadNewest.isPending}
                onClick={() => loadNewest.mutate(customer.id)}
              >
                Load the newest version
              </Button>
            )}
          </div>
        )}

        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={save.isPending}>
            {save.isPending ? "Saving..." : "Save"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

export default CustomerDialog;
```

**Step by step:**

1. **One form for both.** If `customer` is given, we edit. Two almost equal forms would soon become different by mistake.
2. **`onSuccess` waits** for `invalidateQueries`. The dialog closes when the new list is there. So the user never sees the old value for a moment. For the statistics, nobody has to wait, so there is `void`: "I know that this is a promise, and I don't wait".
3. **Errors for fields** come from the server: the email exists already. `setError` shows them exactly where the user can repair them, and `shouldFocus` moves the cursor there.
4. **`defaultValues: customer`** contains more fields than the form (`id`, `version`). Zod removes them before sending.

### The conflict

Ben and Anna open the same customer. Ben changes the email and saves. A minute later, Anna changes the plan and saves. Without protection, Anna's form would send the **old** email, and Ben's change would be gone. Nobody would notice it.

```text
Anna                          Server                       Ben
opens version 1  ◄──────────  version 1  ──────────────►  opens version 1
                              version 2  ◄──────────────  saves
saves version 1  ──────────►  409: "Somebody else..."
loads version 2  ◄──────────  version 2
saves version 2  ──────────►  version 3
```

Our app says what has happened, and offers the newest version. For larger forms, you could show both versions next to each other.

## 3. Deleting

```tsx
// src/features/customers/DeleteDialog.tsx
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getErrorText } from "../../lib/http";
import Button from "../../ui/Button";
import Dialog from "../../ui/Dialog";
import { showToast } from "../../ui/toasts";
import type { Customer } from "./customer";
import { deleteCustomer } from "./customersApi";

type Props = { customer: Customer; onClose: () => void; onDeleted: () => void };

function DeleteDialog({ customer, onClose, onDeleted }: Props) {
  const queryClient = useQueryClient();
  const remove = useMutation({
    mutationFn: () => deleteCustomer(customer.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["customers"] });
      void queryClient.invalidateQueries({ queryKey: ["stats"] });
      showToast(`${customer.name} was deleted`);
      onDeleted();
    },
  });

  return (
    <Dialog title={`Delete ${customer.name}?`} onClose={onClose}>
      <p className="mb-4">This can't be undone.</p>
      {remove.isError && (
        <p role="alert" className="mb-4 text-red-700">
          {getErrorText(remove.error)}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button onClick={onClose}>Keep</Button>
        <Button variant="danger" disabled={remove.isPending} onClick={() => remove.mutate()}>
          Delete
        </Button>
      </div>
    </Dialog>
  );
}

export default DeleteDialog;
```

- **The title contains the name.** "Are you sure?" is clicked away without reading. "Delete Anna Sommer?" isn't.
- **The buttons say what they do:** "Keep" and "Delete", instead of "No" and "Yes".
- "Keep" is first in the code, so it gets the focus. Whoever presses Enter by mistake destroys nothing.

**No optimistic update here.** We could remove the line immediately, before the server answers (Lesson 98). But deleting is rare and serious. Here it is better if the screen shows the truth.

## 4. The page, complete

```tsx
// src/features/customers/CustomersPage.tsx
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useSearchParams } from "react-router";
import Button from "../../ui/Button";
import Field from "../../ui/Field";
import Pagination from "../../ui/Pagination";
import SearchField from "../../ui/SearchField";
import CustomerDialog from "./CustomerDialog";
import CustomerTable from "./CustomerTable";
import DeleteDialog from "./DeleteDialog";
import type { Customer } from "./customer";
import { changeParams, readParams, writeParams } from "./listParams";
import type { ListParams } from "./listParams";
import { useCustomers } from "./useCustomers";

type OpenDialog =
  | { type: "create" }
  | { type: "edit"; customer: Customer }
  | { type: "delete"; customer: Customer }
  | null;

type Props = { canWrite: boolean; canDelete: boolean };

function CustomersPage({ canWrite, canDelete }: Props) {
  const [search, setSearch] = useSearchParams();
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const params = readParams(search);
  const { data, isError, isPlaceholderData, refetch } = useCustomers(params);

  function change(values: Partial<ListParams>, options?: { replace: boolean }) {
    setSearch(writeParams(changeParams(params, values)), options);
  }

  function handleDeleted() {
    flushSync(() => setDialog(null)); // first close, because everything behind it is blocked
    headingRef.current?.focus(); // the button "Delete" doesn't exist anymore
  }

  function renderActions(customer: Customer) {
    return (
      <div className="flex gap-2">
        <Button
          aria-label={`Edit ${customer.name}`}
          onClick={() => setDialog({ type: "edit", customer })}
        >
          Edit
        </Button>
        {canDelete && (
          <Button
            aria-label={`Delete ${customer.name}`}
            onClick={() => setDialog({ type: "delete", customer })}
          >
            Delete
          </Button>
        )}
      </div>
    );
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-bold">
          Customers
        </h1>
        {canWrite && (
          <Button variant="primary" onClick={() => setDialog({ type: "create" })}>
            New customer
          </Button>
        )}
      </div>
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
              renderActions={canWrite ? renderActions : undefined}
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

      {dialog?.type === "create" && <CustomerDialog onClose={() => setDialog(null)} />}
      {dialog?.type === "edit" && (
        <CustomerDialog customer={dialog.customer} onClose={() => setDialog(null)} />
      )}
      {dialog?.type === "delete" && (
        <DeleteDialog
          customer={dialog.customer}
          onClose={() => setDialog(null)}
          onDeleted={handleDeleted}
        />
      )}
    </>
  );
}

export default CustomersPage;
```

**The focus:** after closing a dialog, the browser gives the focus back to the button that opened it. But after deleting, this button is gone. The focus would jump to the beginning of the page, and a keyboard user would have to start from the top. So we put it on the heading.

**`flushSync`** tells React: "Do this update now, not later". While a modal dialog is open, nothing behind it can get the focus. So the dialog must be closed before the next line. You need `flushSync` very rarely, almost only for the focus and for scrolling.

**`aria-label="Edit Anna Sommer"`**: eight buttons with the name "Edit" would be useless in a list of all buttons.

## 5. Connecting roles and customers

`features/customers` doesn't know that there are roles. It has only two switches, `canWrite` and `canDelete`. `app` connects them:

```tsx
// src/app/CustomersRoute.tsx
import { CustomersPage } from "../features/customers";
import { can, useUser } from "../features/users";

function CustomersRoute() {
  const user = useUser();
  return (
    <CustomersPage
      canWrite={can(user, "customers:write")}
      canDelete={can(user, "customers:delete")}
    />
  );
}

export default CustomersRoute;
```

```tsx
// src/app/App.tsx
import { Suspense, lazy } from "react";
import { Route, Routes } from "react-router";
import { LoginPage, LogoutPage, RequirePermission, RequireUser } from "../features/users";
import Layout from "./Layout";

const CustomersRoute = lazy(() => import("./CustomersRoute"));

function App() {
  return (
    <Suspense fallback={<p className="p-6">Loading...</p>}>
      <Routes>
        <Route path="login" element={<LoginPage />} />
        <Route path="logout" element={<LogoutPage />} />
        <Route element={<RequireUser />}>
          <Route element={<Layout />}>
            <Route index element={<h1 className="text-2xl font-bold">Overview</h1>} />
            <Route path="customers" element={<CustomersRoute />} />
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

Two mutations write `["customers"]` and `["stats"]`. The second key belongs to the statistics of the next lesson. Strictly speaking, this breaks our border rule in a hidden way (Lesson 160). In a larger app, `CustomersPage` would get a prop `onChanged`, and `CustomersRoute` would reload the statistics. This is Exercise 2.

::: details The start file of the demo on this page

```tsx
// src/CrudDemo.tsx
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import App from "./app/App";
import { createQueryClient } from "./app/queryClient";
import { startDemoApi } from "./mocks/demo";
import { showToast } from "./ui/toasts";
import "./index.css";

startDemoApi("u1"); // Anna is logged in
const queryClient = createQueryClient();

async function changeAsColleague() {
  const list = await (await fetch("/api/customers")).json();
  const [first] = list.items;
  await fetch(`/api/customers/${first.id}`, {
    method: "PUT",
    body: JSON.stringify({ ...first, plan: "business" }),
  });
  showToast(`Ben has changed ${first.name} to business`);
}

function CrudDemo() {
  return (
    <QueryClientProvider client={queryClient}>
      <p className="bg-slate-200 p-2 text-sm">
        <button
          className="cursor-pointer underline"
          onClick={() => setTimeout(changeAsColleague, 6000)}
        >
          In 6 seconds, a colleague changes the first customer
        </button>
      </p>
      <MemoryRouter initialEntries={["/customers"]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

export default CrudDemo;
```

:::

## 6. Tests

```tsx
// src/features/customers/crud.test.tsx
import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { openApp } from "../../mocks/openApp";

const firstCustomer = "/customers?q=anna.sommer1@";

describe("create", () => {
  it("shows the errors of the server at the right field", async () => {
    const { user } = openApp("/customers", "ben");
    await user.click(await screen.findByRole("button", { name: "New customer" }));
    const dialog = within(screen.getByRole("dialog", { name: "New customer" }));
    await user.click(dialog.getByRole("button", { name: "Save" }));
    expect(await dialog.findByText(/at least 2 characters/)).toBeVisible();

    await user.type(dialog.getByLabelText("Name"), "Zoe Zimmer");
    await user.type(dialog.getByLabelText("Email"), "anna.sommer1@example.com");
    await user.click(dialog.getByRole("button", { name: "Save" }));
    expect(await dialog.findByText(/already a customer/)).toBeVisible();
    expect(dialog.getByLabelText("Email")).toHaveFocus();

    await user.clear(dialog.getByLabelText("Email"));
    await user.type(dialog.getByLabelText("Email"), "zoe@example.com");
    await user.click(dialog.getByRole("button", { name: "Save" }));

    expect(await screen.findByText("54 customers")).toBeVisible();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByText("Zoe Zimmer was saved")).toBeVisible();
  });
});

describe("edit", () => {
  it("doesn't overwrite the change of a colleague", async () => {
    const { user, send } = openApp(firstCustomer, "ben");
    await user.click(await screen.findByRole("button", { name: "Edit Anna Sommer" }));
    const dialog = within(screen.getByRole("dialog"));

    const change = { name: "Anna Winter", email: "anna.sommer1@example.com" };
    await send("/api/customers/c1", {
      method: "PUT",
      body: JSON.stringify({ ...change, plan: "business", status: "active", version: 1 }),
    });
    await user.selectOptions(dialog.getByLabelText("State"), "paused");
    await user.click(dialog.getByRole("button", { name: "Save" }));
    expect(await dialog.findByRole("alert")).toHaveTextContent("Somebody else has changed");

    await user.click(dialog.getByRole("button", { name: "Load the newest version" }));
    expect(await dialog.findByDisplayValue("Anna Winter")).toBeVisible();
    await user.selectOptions(dialog.getByLabelText("State"), "paused");
    await user.click(dialog.getByRole("button", { name: "Save" }));

    expect(await screen.findByText("Anna Winter was saved")).toBeVisible();
    expect(screen.getByRole("row", { name: /Anna Winter.*business.*paused/ })).toBeVisible();
  });
});

describe("delete", () => {
  it("asks first, and then deletes", async () => {
    const { user } = openApp(firstCustomer, "anna");
    await user.click(await screen.findByRole("button", { name: "Delete Anna Sommer" }));
    await user.click(screen.getByRole("button", { name: "Keep" }));
    expect(screen.getByText("1 customer")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Delete Anna Sommer" }));
    const dialog = within(screen.getByRole("dialog", { name: "Delete Anna Sommer?" }));
    await user.click(dialog.getByRole("button", { name: "Delete" }));

    expect(await screen.findByText("0 customers")).toBeVisible();
    expect(screen.getByRole("heading", { name: "Customers" })).toHaveFocus();
  });
});

describe("roles", () => {
  it.each([
    { person: "carla", create: 0, edit: 0, remove: 0 },
    { person: "ben", create: 1, edit: 8, remove: 0 },
    { person: "anna", create: 1, edit: 8, remove: 8 },
  ] as const)("shows $person the right buttons", async ({ person, create, edit, remove }) => {
    openApp("/customers", person);
    await screen.findByText("53 customers");

    expect(screen.queryAllByRole("button", { name: "New customer" })).toHaveLength(create);
    expect(screen.queryAllByRole("button", { name: /^Edit/ })).toHaveLength(edit);
    expect(screen.queryAllByRole("button", { name: /^Delete/ })).toHaveLength(remove);
  });
});
```

`send` in the second test is the colleague: it changes the customer on the server, without the app knowing about it.

## Common bugs

| Problem | Cause |
| --- | --- |
| The form shows the values of the last customer | The dialog stays rendered. Use `{isOpen && <Dialog>}` or a `key` |
| After saving, the old value appears for a moment | `onSuccess` doesn't wait for `invalidateQueries` |
| Changes of colleagues disappear | No version, or it isn't sent |
| "Cancel" saves | `type="button"` is missing. Our `Button` has it by default |
| Escape closes the dialog, but it doesn't open again | `onCancel` isn't handled |

## Exercises

**Exercise 1.** The user has typed something and presses Escape by mistake. Everything is gone. Improve it.

**Exercise 2.** Remove the key `["stats"]` from the feature `customers`, and connect both in `app`.

**Exercise 3.** The version could also be left out of the request, and the server compares all fields. What are the disadvantages?

## Solutions

**Exercise 1.** `formState.isDirty` says if something was changed. Before closing: `if (isDirty && !window.confirm("Discard your changes?")) return;`. Nicer than `window.confirm` is a message inside the dialog.

**Exercise 2.** `CustomersPage` gets `onChanged: () => void`, passes it to both dialogs, and they call it in `onSuccess`. In `CustomersRoute`:

```tsx
const queryClient = useQueryClient();
// ...
onChanged={() => queryClient.invalidateQueries({ queryKey: ["stats"] })}
```

Then even an "import" in the form of a text is gone.

**Exercise 3.** The app would have to send all old values too. And if a colleague changes something and then changes it back, nobody would notice it. A version is one number, and it is always right.
