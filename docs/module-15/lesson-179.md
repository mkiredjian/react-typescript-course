# Lesson 179: Project 5, the task board

Module 15, Project 5. The goal is the heart of the app: tasks that move immediately, a form for editing, and a team.

<DemoFrame name="l179-1/TeamDemo" sizes fixedHeight minHeight="640" />

`anna@example.com` or `ben@example.com`, with `demo-password`.

## 1. The rules, without React

```ts
// src/features/boards/tasks.ts
import type { Task, TaskStatus } from "../../../shared/schemas";
import { taskStatuses } from "../../../shared/schemas";

export const statusNames: Record<TaskStatus, string> = {
  todo: "To do",
  doing: "Doing",
  done: "Done",
};

export function getNeighbor(status: TaskStatus, step: -1 | 1): TaskStatus | undefined {
  return taskStatuses[taskStatuses.indexOf(status) + step];
}

export function isOverdue(task: Task, today: string): boolean {
  return task.status !== "done" && task.dueDate !== null && task.dueDate < today;
}

/** Tasks with a date first, the most urgent at the top. */
export function sortTasks(tasks: Task[]): Task[] {
  return tasks.toSorted((a, b) => (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999"));
}

export const getToday = (now = new Date()) =>
  [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((part) => String(part).padStart(2, "0"))
    .join("-");
```

- Dates in the form `2026-12-23` can be compared as texts. That is why this form is so practical.
- `getNeighbor("done", 1)` is `undefined`. The return type says so, and every caller has to think about it.
- `getToday` uses the **local** date of the user, and not UTC. At 00:30 in Berlin, `toISOString()` would still say yesterday.

## 2. Requests

```ts
// src/features/boards/tasksApi.ts
import { z } from "zod";
import { taskSchema } from "../../../shared/schemas";
import type { TaskInput, TaskStatus } from "../../../shared/schemas";
import { nothing, request } from "../../lib/http";
import { boardPath } from "./boardsApi";

const taskPath = (boardId: string, taskId: string) =>
  `${boardPath(boardId)}/tasks/${encodeURIComponent(taskId)}`;

export const fetchTasks = (boardId: string) =>
  request(z.array(taskSchema), `${boardPath(boardId)}/tasks`);

export const createTask = (boardId: string, input: TaskInput) =>
  request(taskSchema, `${boardPath(boardId)}/tasks`, { method: "POST", body: input });

export const updateTask = (boardId: string, taskId: string, version: number, input: TaskInput) =>
  request(taskSchema, taskPath(boardId, taskId), { method: "PUT", body: { ...input, version } });

export const moveTask = (boardId: string, taskId: string, status: TaskStatus) =>
  request(taskSchema, `${taskPath(boardId, taskId)}/status`, { method: "PUT", body: { status } });

export const deleteTask = (boardId: string, taskId: string) =>
  request(nothing, taskPath(boardId, taskId), { method: "DELETE" });
```

## 3. Moving: first the screen, then the server

When you move a card, you don't want to wait. So the app changes the screen **at once**, and sends the request in the background. If it fails, the card goes back. This is an **optimistic update** (Lesson 98):

```ts
// src/features/boards/useTasks.ts
import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import type { TaskStatus } from "../../../shared/schemas";
import { getErrorText } from "../../lib/http";
import { showToast } from "../../ui/toasts";
import { fetchTasks, moveTask } from "./tasksApi";
import { boardsQuery } from "./useBoards";

export const tasksQuery = (boardId: string) =>
  queryOptions({
    queryKey: ["boards", boardId, "tasks"],
    queryFn: () => fetchTasks(boardId),
    refetchInterval: 30_000,
  });

/** After a change: load the tasks, and the numbers in the list of boards. */
export function useRefreshTasks(boardId: string) {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: boardsQuery.queryKey, exact: true });
    return queryClient.invalidateQueries({ queryKey: tasksQuery(boardId).queryKey });
  };
}

export function useMoveTask(boardId: string) {
  const queryClient = useQueryClient();
  const refresh = useRefreshTasks(boardId);
  const { queryKey } = tasksQuery(boardId);
  const mutationKey = ["move", boardId];

  function setStatus(taskId: string, status: TaskStatus) {
    queryClient.setQueryData(queryKey, (tasks) =>
      tasks?.map((task) => (task.id === taskId ? { ...task, status } : task)),
    );
  }

  return useMutation({
    mutationKey,
    scope: { id: `move-${boardId}` },
    mutationFn: ({ taskId, status }: { taskId: string; status: TaskStatus }) =>
      moveTask(boardId, taskId, status),
    onMutate: async ({ taskId, status }) => {
      await queryClient.cancelQueries({ queryKey });
      const before = queryClient.getQueryData(queryKey)?.find(({ id }) => id === taskId)?.status;
      setStatus(taskId, status);
      return { before };
    },
    onError: (error, { taskId }, context) => {
      if (context?.before) setStatus(taskId, context.before);
      showToast(getErrorText(error));
    },
    onSettled: () => {
      if (queryClient.isMutating({ mutationKey }) === 1) return refresh();
    },
  });
}
```

**Step by step:**

1. **`cancelQueries`** stops a request that is just running. Its old answer would otherwise overwrite our new state.
2. **`before`** remembers only the status of **this** task. If we saved the whole list and restored it, we would also undo other moves.
3. **`scope`**: if you click fast, the requests are sent **one after the other**. Without it, "Doing" could arrive after "Done".
4. **`isMutating(...) === 1`**: if five moves are running, only the last one loads the list again. Otherwise the cards would jump back and forth.
5. **`refetchInterval`**: every 30 seconds, we see what the colleagues have done. In a hidden tab, TanStack Query stops automatically.

## 4. A card

```tsx
// src/features/boards/TaskCard.tsx
import { useEffect, useRef } from "react";
import type { Task, TaskStatus, User } from "../../../shared/schemas";
import { formatDate } from "../../lib/dates";
import { getNeighbor, isOverdue, statusNames } from "./tasks";

type Props = {
  task: Task;
  assignee: User | undefined;
  today: string;
  shouldFocus: boolean;
  onOpen: () => void;
  onMove: (status: TaskStatus) => void;
};

const moveStyles =
  "size-10 cursor-pointer rounded-lg border border-line hover:bg-slate-100 disabled:invisible";

function TaskCard({ task, assignee, today, shouldFocus, onOpen, onMove }: Props) {
  const titleRef = useRef<HTMLButtonElement>(null);
  const previous = getNeighbor(task.status, -1);
  const next = getNeighbor(task.status, 1);

  // After moving, the card is a new element in another column
  useEffect(() => {
    if (shouldFocus) titleRef.current?.focus();
  }, [shouldFocus]);

  return (
    <li className="rounded-lg border border-line bg-white p-3 shadow-sm">
      <button
        ref={titleRef}
        type="button"
        onClick={onOpen}
        className="w-full cursor-pointer text-left font-medium break-words hover:underline"
      >
        {task.title}
      </button>
      <div className="mt-2 flex items-center justify-between gap-2">
        <button
          type="button"
          disabled={!previous}
          aria-label={previous && `Move "${task.title}" to ${statusNames[previous]}`}
          onClick={() => previous && onMove(previous)}
          className={moveStyles}
        >
          ←
        </button>
        <p className="text-center text-sm text-ink-soft">
          {assignee?.name ?? "Nobody"}
          {task.dueDate && (
            <span className={isOverdue(task, today) ? "block font-semibold text-red-700" : "block"}>
              {isOverdue(task, today) && "Late: "}
              {formatDate(task.dueDate)}
            </span>
          )}
        </p>
        <button
          type="button"
          disabled={!next}
          aria-label={next && `Move "${task.title}" to ${statusNames[next]}`}
          onClick={() => next && onMove(next)}
          className={moveStyles}
        >
          →
        </button>
      </div>
    </li>
  );
}

export default TaskCard;
```

```ts
// src/lib/dates.ts
const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

/** "2026-12-23" becomes "23 Dec". */
export const formatDate = (date: string) => day.format(new Date(date));
```

**Why buttons, and no drag and drop?** Buttons work for everybody: with the keyboard, with a screen reader, and on a phone in the tram. Drag and drop is a nice **addition**, but it should never be the only way. So we build the version that works for all first.

**`shouldFocus`:** React removes the card from one column and creates it in another. The button that you have just pressed doesn't exist anymore, and the focus is lost. So the moved card takes it. "Late" is a word, not only a red color.

## 5. The dialog for a task

```tsx
// src/features/boards/TaskDialog.tsx
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { taskInputSchema } from "../../../shared/schemas";
import type { Task, TaskInput, User } from "../../../shared/schemas";
import { ApiError, getErrorText } from "../../lib/http";
import Button from "../../ui/Button";
import Dialog from "../../ui/Dialog";
import Field from "../../ui/Field";
import { createTask, deleteTask, updateTask } from "./tasksApi";
import { tasksQuery, useRefreshTasks } from "./useTasks";

type Props = { boardId: string; members: User[]; task?: Task; onClose: () => void };

const toForm = (task?: Task) => ({
  title: task?.title ?? "",
  description: task?.description ?? "",
  assigneeId: task?.assigneeId ?? "",
  dueDate: task?.dueDate ?? "",
});

function TaskDialog({ boardId, members, task, onClose }: Props) {
  const queryClient = useQueryClient();
  const refresh = useRefreshTasks(boardId);
  const [version, setVersion] = useState(task?.version ?? 0);
  const { register, handleSubmit, reset, setError, formState } = useForm({
    resolver: zodResolver(taskInputSchema),
    defaultValues: toForm(task),
  });
  const { errors } = formState;

  async function finish() {
    await refresh();
    onClose();
  }

  const save = useMutation({
    mutationFn: (input: TaskInput) =>
      task ? updateTask(boardId, task.id, version, input) : createTask(boardId, input),
    onSuccess: finish,
    onError: (error) => {
      if (!(error instanceof ApiError)) return;
      for (const field of ["title", "description", "assigneeId", "dueDate"] as const) {
        const message = error.fieldErrors[field];
        if (message) setError(field, { message });
      }
    },
  });

  const remove = useMutation({
    mutationFn: (taskId: string) => deleteTask(boardId, taskId),
    onSuccess: finish,
  });

  const loadNewest = useMutation({
    mutationFn: () => queryClient.fetchQuery({ ...tasksQuery(boardId), staleTime: 0 }),
    onSuccess: (tasks) => {
      const newest = tasks.find(({ id }) => id === task?.id);
      if (!newest) return onClose(); // somebody has deleted it
      setVersion(newest.version);
      reset(toForm(newest));
      save.reset();
    },
  });

  const error = save.error ?? remove.error;
  const isConflict = error instanceof ApiError && error.status === 409;

  return (
    <Dialog title={task ? "Edit task" : "New task"} onClose={onClose}>
      <form
        noValidate
        className="grid gap-4"
        onSubmit={(event) => handleSubmit((input) => save.mutate(input))(event)}
      >
        <Field label="Title" error={errors.title?.message}>
          {(control) => <input {...control} {...register("title")} autoComplete="off" />}
        </Field>
        <Field label="Description" error={errors.description?.message}>
          {(control) => (
            <textarea
              {...control}
              {...register("description")}
              className={`${control.className} h-24 py-2`}
            />
          )}
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Person" error={errors.assigneeId?.message}>
            {(control) => (
              <select {...control} {...register("assigneeId")}>
                <option value="">Nobody</option>
                {members.map(({ id, name }) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Until" error={errors.dueDate?.message}>
            {(control) => <input {...control} {...register("dueDate")} type="date" />}
          </Field>
        </div>
        {error && (
          <div role="alert" className="rounded-lg bg-red-50 p-3 text-red-900">
            <p>{getErrorText(error)}</p>
            {isConflict && (
              <Button
                className="mt-2"
                disabled={loadNewest.isPending}
                onClick={() => loadNewest.mutate()}
              >
                Load the newest version
              </Button>
            )}
          </div>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          {task && (
            <Button
              variant="danger"
              className="mr-auto"
              disabled={remove.isPending}
              onClick={() => remove.mutate(task.id)}
            >
              Delete
            </Button>
          )}
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={save.isPending}>
            {save.isPending ? "Saving..." : "Save"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

export default TaskDialog;
```

`toForm` translates `null` into an empty text, because a form field can't contain `null`. In the other direction, `emptyToNull` in the shared schema does it. So each direction has exactly one place.

The conflict works as in Lesson 166. Editing only asks for a comparison of the version, and moving a card doesn't disturb a colleague who is writing a description.

## 6. The team

```tsx
// src/features/boards/MembersDialog.tsx
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { memberInputSchema } from "../../../shared/schemas";
import type { Board } from "../../../shared/schemas";
import { ApiError, getErrorText } from "../../lib/http";
import Button from "../../ui/Button";
import Dialog from "../../ui/Dialog";
import Field from "../../ui/Field";
import { addMember } from "./boardsApi";
import { boardQuery } from "./useBoards";

type Props = { board: Board; isOwner: boolean; onClose: () => void };

function MembersDialog({ board, isOwner, onClose }: Props) {
  const queryClient = useQueryClient();
  const { register, handleSubmit, reset, formState } = useForm({
    resolver: zodResolver(memberInputSchema),
    defaultValues: { email: "" },
  });
  const invite = useMutation({
    mutationFn: (input: { email: string }) => addMember(board.id, input),
    onSuccess: (changed) => {
      queryClient.setQueryData(boardQuery(board.id).queryKey, changed);
      reset();
    },
  });
  const serverError =
    invite.error instanceof ApiError && invite.error.fieldErrors.email
      ? invite.error.fieldErrors.email
      : invite.error && getErrorText(invite.error);

  return (
    <Dialog title="Team" onClose={onClose}>
      <ul className="mb-4 grid gap-2">
        {board.members.map(({ id, name, email }) => (
          <li key={id}>
            <strong>{name}</strong> {id === board.ownerId && "(owner)"}
            <br />
            <span className="text-sm text-ink-soft">{email}</span>
          </li>
        ))}
      </ul>
      {isOwner && (
        <form
          noValidate
          className="mb-4 grid gap-2"
          onSubmit={(event) => handleSubmit((input) => invite.mutate(input))(event)}
        >
          <Field
            label="Invite by email"
            error={formState.errors.email?.message ?? serverError ?? undefined}
          >
            {(control) => (
              <input {...control} {...register("email")} type="email" autoComplete="off" />
            )}
          </Field>
          <Button type="submit" disabled={invite.isPending}>
            Invite
          </Button>
        </form>
      )}
      <Button variant="primary" onClick={onClose}>
        Close
      </Button>
    </Dialog>
  );
}

export default MembersDialog;
```

The server answers with the changed board, so we put it into the cache directly. A second request isn't necessary.

## 7. The page

```tsx
// src/features/boards/BoardPage.tsx
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import { taskStatuses } from "../../../shared/schemas";
import type { Task, TaskStatus } from "../../../shared/schemas";
import { ApiError, getErrorText } from "../../lib/http";
import Button from "../../ui/Button";
import Dialog from "../../ui/Dialog";
import MembersDialog from "./MembersDialog";
import TaskCard from "./TaskCard";
import TaskDialog from "./TaskDialog";
import { deleteBoard } from "./boardsApi";
import { getToday, sortTasks, statusNames } from "./tasks";
import { boardQuery, boardsQuery } from "./useBoards";
import { tasksQuery, useMoveTask } from "./useTasks";

type OpenDialog = { type: "create" | "members" | "delete" } | { type: "edit"; task: Task } | null;

function DeleteBoardDialog({
  id,
  name,
  onClose,
}: {
  id: string;
  name: string;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const remove = useMutation({
    mutationFn: () => deleteBoard(id),
    onSuccess: async () => {
      await navigate("/");
      queryClient.removeQueries({ queryKey: boardQuery(id).queryKey });
      await queryClient.invalidateQueries({ queryKey: boardsQuery.queryKey, exact: true });
    },
  });

  return (
    <Dialog title={`Delete "${name}"?`} onClose={onClose}>
      <p className="mb-4">All tasks of this board are deleted too. This can't be undone.</p>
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

function BoardPage({ userId }: { userId: string }) {
  const { boardId = "" } = useParams();
  const [search, setSearch] = useSearchParams();
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const [moved, setMoved] = useState<{ task: Task; status: TaskStatus } | null>(null);
  const board = useQuery(boardQuery(boardId));
  const tasks = useQuery(tasksQuery(boardId));
  const move = useMoveTask(boardId);

  const error = board.error ?? tasks.error;
  if (error) {
    const isMissing = error instanceof ApiError && error.status === 404;
    return (
      <div role="alert">
        <p className="mb-2">
          {isMissing ? "This board doesn't exist, or you are not a member." : getErrorText(error)}
        </p>
        <Link to="/" className="underline">
          All boards
        </Link>
      </div>
    );
  }
  if (!board.data || !tasks.data) return <p>Loading...</p>;

  const { name, ownerId, members } = board.data;
  const onlyMine = search.get("mine") === "1";
  const visible = sortTasks(tasks.data).filter((task) => !onlyMine || task.assigneeId === userId);
  const today = getToday();

  function handleMove(task: Task, status: TaskStatus) {
    setMoved({ task, status });
    move.mutate({ taskId: task.id, status });
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-2xl font-bold break-words">{name}</h1>
        <Button
          aria-pressed={onlyMine}
          className={onlyMine ? "ring-2 ring-brand" : ""}
          onClick={() => setSearch(onlyMine ? {} : { mine: "1" })}
        >
          {onlyMine && <span aria-hidden="true">✓&nbsp;</span>}
          Only my tasks
        </Button>
        <Button onClick={() => setDialog({ type: "members" })}>Team ({members.length})</Button>
        {ownerId === userId && (
          <Button onClick={() => setDialog({ type: "delete" })}>Delete board</Button>
        )}
        <Button variant="primary" onClick={() => setDialog({ type: "create" })}>
          New task
        </Button>
      </div>
      <p role="status" className="sr-only">
        {moved && `"${moved.task.title}" is now in ${statusNames[moved.status]}`}
      </p>
      <div className="grid gap-4 md:grid-cols-3">
        {taskStatuses.map((status) => {
          const column = visible.filter((task) => task.status === status);
          return (
            <section
              key={status}
              aria-label={statusNames[status]}
              className="rounded-xl bg-slate-200 p-3"
            >
              <h2 className="mb-3 font-bold">
                {statusNames[status]} ({column.length})
              </h2>
              <ul className="grid gap-3">
                {column.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    today={today}
                    assignee={members.find(({ id }) => id === task.assigneeId)}
                    shouldFocus={moved?.task.id === task.id}
                    onOpen={() => setDialog({ type: "edit", task })}
                    onMove={(newStatus) => handleMove(task, newStatus)}
                  />
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      {dialog?.type === "create" && (
        <TaskDialog boardId={boardId} members={members} onClose={() => setDialog(null)} />
      )}
      {dialog?.type === "edit" && (
        <TaskDialog
          boardId={boardId}
          members={members}
          task={dialog.task}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.type === "members" && (
        <MembersDialog
          board={board.data}
          isOwner={ownerId === userId}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.type === "delete" && (
        <DeleteBoardDialog id={boardId} name={name} onClose={() => setDialog(null)} />
      )}
    </>
  );
}

export default BoardPage;
```

- **Both queries start at the same time,** because they stand next to each other. Not first the board and then the tasks (Lesson 155).
- **"This board doesn't exist, or you are not a member."** The server gives the same answer for both, so the message must be honest about it.
- **The filter is in the address:** `?mine=1` stays after a reload. Why isn't it a checkbox? React Router changes the address a tiny moment later (in a transition). Until then, a controlled checkbox would jump back to its old state. A button with `aria-pressed` has no state of its own, so nothing can jump. A screen reader says "Only my tasks, pressed".
- **`role="status"`** tells a screen reader where the card has gone. Others see it anyway, so the text is hidden (`sr-only`).
- **Where is the state?** The tasks are in the query cache, the filter is in the address, and only the open dialog and the last move are in `useState`. No global store is necessary.

```ts
// src/features/boards/index.ts
export { default as BoardPage } from "./BoardPage";
export { default as BoardsPage } from "./BoardsPage";
```

```tsx
// src/app/App.tsx
import { Route, Routes, useParams } from "react-router";
import { LoginPage, LogoutPage, RegisterPage, RequireUser, useUser } from "../features/auth";
import { BoardPage, BoardsPage } from "../features/boards";
import Layout from "./Layout";

function BoardsRoute() {
  return <BoardsPage userId={useUser().id} />;
}

function BoardRoute() {
  const { boardId } = useParams();
  return <BoardPage key={boardId} userId={useUser().id} />;
}

function App() {
  return (
    <Routes>
      <Route path="login" element={<LoginPage />} />
      <Route path="register" element={<RegisterPage />} />
      <Route path="logout" element={<LogoutPage />} />
      <Route element={<RequireUser />}>
        <Route element={<Layout />}>
          <Route index element={<BoardsRoute />} />
          <Route path="boards/:boardId" element={<BoardRoute />} />
          <Route path="*" element={<p>This page doesn't exist.</p>} />
        </Route>
      </Route>
    </Routes>
  );
}

export default App;
```

::: details The start file of the demo

```tsx
// src/TeamDemo.tsx
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import App from "./app/App";
import { createQueryClient } from "./app/queryClient";
import { startDemoApi } from "./mocks/demo";
import "./index.css";

startDemoApi();
const queryClient = createQueryClient();

function TeamDemo() {
  return (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <App />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

export default TeamDemo;
```

:::

## 8. Tests

```ts
// src/features/boards/tasks.test.ts
import { expect, it } from "vitest";
import type { Task } from "../../../shared/schemas";
import { getNeighbor, getToday, isOverdue, sortTasks } from "./tasks";

const task: Task = {
  id: "1",
  boardId: "b",
  title: "Test",
  description: "",
  status: "todo",
  assigneeId: null,
  dueDate: "2026-12-23",
  version: 1,
};

it("is late from the next day, but never when it is done", () => {
  expect(isOverdue(task, "2026-12-23")).toBe(false);
  expect(isOverdue(task, "2026-12-24")).toBe(true);
  expect(isOverdue({ ...task, status: "done" }, "2026-12-24")).toBe(false);
  expect(isOverdue({ ...task, dueDate: null }, "2026-12-24")).toBe(false);
});

it("knows the neighbors", () => {
  expect(getNeighbor("todo", 1)).toBe("doing");
  expect(getNeighbor("todo", -1)).toBeUndefined();
  expect(getNeighbor("done", 1)).toBeUndefined();
});

it("puts tasks without a date at the end", () => {
  const later = { ...task, id: "2", dueDate: "2027-01-01" };
  const without = { ...task, id: "3", dueDate: null };
  expect(sortTasks([without, later, task]).map(({ id }) => id)).toEqual(["1", "2", "3"]);
});

it("uses the local date", () => {
  expect(getToday(new Date(2026, 0, 5, 0, 30))).toBe("2026-01-05");
});
```

```tsx
// src/features/boards/BoardPage.test.tsx
import { screen, waitFor, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { openApp } from "../../mocks/openApp";

const openBoard = (as: "anna" | "ben") => openApp({ as, address: (id) => `/boards/${id}` });
const column = async (name: string) => within(await screen.findByRole("region", { name }));

it("moves a task at once, and saves it", async () => {
  const { user, store, boardId } = await openBoard("anna");
  const send = vi.mocked(fetch).getMockImplementation()!;
  let finish = () => {};
  const answer = new Promise<void>((resolve) => (finish = resolve));
  const button = await screen.findByRole("button", { name: 'Move "Write the texts" to Doing' });
  vi.mocked(fetch).mockImplementation(async (...request) => {
    await answer; // a very slow server
    return send(...request);
  });

  await user.click(button);
  const doing = await column("Doing");
  expect(await doing.findByRole("button", { name: "Write the texts" })).toHaveFocus();
  expect((await store.listTasks(boardId))[0].status).toBe("todo");

  finish();
  await waitFor(async () => expect((await store.listTasks(boardId))[0].status).toBe("doing"));
});

it("puts the card back if the server refuses", async () => {
  const { user, store, boardId } = await openBoard("anna");
  const button = await screen.findByRole("button", { name: 'Move "Choose the photos" to Doing' });
  const photos = (await store.listTasks(boardId)).find(({ title }) => title.includes("photos"))!;
  vi.mocked(fetch).mockRejectedValueOnce(new TypeError("Failed to fetch"));

  await user.click(button);

  expect(await screen.findByText(/didn't work/)).toBeVisible();
  expect((await column("To do")).getByRole("button", { name: photos.title })).toBeVisible();
});

it("creates a task for a colleague", async () => {
  const { user } = await openBoard("ben");
  await user.click(await screen.findByRole("button", { name: "New task" }));
  const dialog = within(screen.getByRole("dialog", { name: "New task" }));
  await user.click(dialog.getByRole("button", { name: "Save" }));
  expect(await dialog.findByText("Please enter a title")).toBeVisible();

  await user.type(dialog.getByLabelText("Title"), "Call the printer");
  await user.selectOptions(dialog.getByLabelText("Person"), "Anna");
  await user.click(dialog.getByRole("button", { name: "Save" }));

  const todo = await column("To do");
  expect(await todo.findByRole("button", { name: "Call the printer" })).toBeVisible();
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

it("doesn't overwrite the text of a colleague", async () => {
  const { user, store, boardId } = await openBoard("anna");
  await user.click(await screen.findByRole("button", { name: "Draw the logo" }));
  const dialog = within(screen.getByRole("dialog", { name: "Edit task" }));

  const logo = (await store.listTasks(boardId)).find(({ title }) => title.includes("logo"))!;
  await store.updateTask(boardId, logo.id, 1, { ...logo, description: "Please in blue" });
  await user.type(dialog.getByLabelText("Description"), "Please in red");
  await user.click(dialog.getByRole("button", { name: "Save" }));
  expect(await dialog.findByRole("alert")).toHaveTextContent("Somebody else has changed");

  await user.click(dialog.getByRole("button", { name: "Load the newest version" }));
  await waitFor(() => expect(dialog.getByLabelText("Description")).toHaveValue("Please in blue"));
});

it("filters my tasks, and shows only the owner how to delete", async () => {
  const { user } = await openBoard("ben");
  await user.click(await screen.findByRole("button", { name: "Only my tasks" }));

  expect(screen.getAllByRole("listitem")).toHaveLength(1);
  expect(screen.getByText("Draw the logo")).toBeVisible();
  expect(screen.queryByRole("button", { name: "Delete board" })).not.toBeInTheDocument();
});

it("invites only people with an account", async () => {
  const { user, store } = await openBoard("anna");
  await store.createUser({ name: "Carla", email: "carla@example.com", passwordHash: "" });
  await user.click(await screen.findByRole("button", { name: "Team (2)" }));
  const dialog = within(screen.getByRole("dialog", { name: "Team" }));

  await user.type(dialog.getByLabelText("Invite by email"), "nobody@example.com");
  await user.click(dialog.getByRole("button", { name: "Invite" }));
  expect(await dialog.findByText(/no account with this email/)).toBeVisible();

  await user.clear(dialog.getByLabelText("Invite by email"));
  await user.type(dialog.getByLabelText("Invite by email"), "carla@example.com");
  await user.click(dialog.getByRole("button", { name: "Invite" }));
  expect(await dialog.findByText("Carla")).toBeVisible();
});

it("deletes a board, and leads back to the list", async () => {
  const { user } = await openBoard("anna");
  await user.click(await screen.findByRole("button", { name: "Delete board" }));
  const dialog = within(screen.getByRole("dialog"));
  await user.click(dialog.getByRole("button", { name: "Delete" }));

  expect(await screen.findByText(/no boards yet/)).toBeVisible();
});

it("explains a board that isn't mine", async () => {
  await openApp({ as: "ben", address: () => "/boards/unknown" });
  expect(await screen.findByRole("alert")).toHaveTextContent("not a member");
});
```

These tests use the **real** API code with the memory storage. So they check much more than tests with invented answers: the rights, the shared rules and the messages.

The first test makes the server very slow on purpose. It proves that the card moves **before** the answer arrives.

## Common bugs

| Problem | Cause |
| --- | --- |
| The card jumps back for a moment | A refetch was running. `cancelQueries` is missing |
| After fast clicks, the card is in the wrong column | The requests overtook each other. `scope` is missing |
| "Edit" shows old values | The dialog isn't created new. `{dialog && <TaskDialog>}` |
| 422 for `assigneeId` | The person was removed from the board in the meantime |

## Exercises

**Exercise 1.** Show how many tasks are late, next to the name of the board.

**Exercise 2.** Why does `onError` restore only the status of one task, and not the whole list?

**Exercise 3.** Add drag and drop as an extra. Which part of our code can you use without a change?

## Solutions

**Exercise 1.** `tasks.data.filter((task) => isOverdue(task, today)).length`. The rule is finished already.

**Exercise 2.** Between the click and the error, other tasks may have moved. With the old list, their moves would be undone on the screen too.

**Exercise 3.** `handleMove(task, status)` and everything behind it. The browser has events for it: `draggable`, `onDragStart`, `onDragOver` and `onDrop`. For touch screens and nice animations, use a library such as `dnd-kit`. The buttons stay.
