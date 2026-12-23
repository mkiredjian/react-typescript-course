# Lesson 112: Which one? And a mini-project

Module 9, Chapter 3. The goal is to choose a tool with good reasons, and to build a task board.

## The same counter four times

**`useState`**

```tsx
const [count, setCount] = useState(0);
<button onClick={() => setCount(count + 1)}>{count}</button>;
```

**Context**

```tsx
const CounterContext = createContext<{ count: number; increment: () => void } | null>(null);

function CounterProvider({ children }: { children: ReactNode }) {
  const [count, setCount] = useState(0);
  return (
    <CounterContext value={{ count, increment: () => setCount((c) => c + 1) }}>
      {children}
    </CounterContext>
  );
}
```

**Redux Toolkit**

```tsx
const counterSlice = createSlice({
  name: "counter",
  initialState: { count: 0 },
  reducers: {
    incremented(state) {
      state.count += 1;
    },
  },
});
// plus the store, the typed hooks and the Provider
const count = useAppSelector((state) => state.counter.count);
dispatch(incremented());
```

**Zustand**

```tsx
const useCounterStore = create<{ count: number; increment: () => void }>()((set) => ({
  count: 0,
  increment: () => set((state) => ({ count: state.count + 1 })),
}));
const count = useCounterStore((state) => state.count);
```

## Comparison

| | `useState` | Context | Zustand | Redux Toolkit |
| --- | --- | --- | --- | --- |
| Installation | No | No | Small | Larger |
| Code to start | Very little | Some | Little | Most |
| Renders only where needed | Yes | No | Yes | Yes |
| Shared by the whole app | No | Yes | Yes | Yes |
| Fixed structure for large teams | – | No | You decide | **Yes** |
| Time travel and history of actions | No | No | With `devtools` | **Yes** |
| Server data included | No | No | No | RTK Query |

## A recommendation

1. **Start with `useState`, the URL and TanStack Query.** Many apps never need more.
2. **Context** for things like theme, language and the user.
3. **Zustand** when several distant components share data that changes often. It is a good default for small and medium apps.
4. **Redux Toolkit** when many developers work on the same complex state, when you need the exact history of all actions, or when the project already uses it.

If your new job has a Redux project, use Redux. Two different systems in one app are worse than one that isn't your favorite.

## Mini-project: a task board

<LiveDemo name="l112-1/BoardDemo" />

**Requirements**

1. Three columns: To do, In progress, Done.
2. Add a task, move it left and right, delete it.
3. "Undo" after deleting.
4. A filter by text.
5. The board is saved in the browser.

### Step 1: where does the data belong?

| Data | Place | Why |
| --- | --- | --- |
| The tasks | Zustand, saved | Columns, cards and the form need them |
| The last deleted task | Zustand, **not** saved | Undo makes no sense a day later |
| The filter | Zustand | The field and all three columns use it. In an app with routes: the URL |
| The text of a new task | The form | Nobody else needs it |
| The number of tasks per column | Calculated | |

### Step 2: the rules as pure functions

```ts
// src/board.ts
export const columns = ["todo", "doing", "done"] as const;
export type ColumnId = (typeof columns)[number];

export const columnTitles: Record<ColumnId, string> = {
  todo: "To do",
  doing: "In progress",
  done: "Done",
};

export type Task = { id: string; title: string; column: ColumnId };

export function moveTask(tasks: Task[], id: string, step: -1 | 1): Task[] {
  return tasks.map((task) => {
    if (task.id !== id) return task;
    const column = columns[columns.indexOf(task.column) + step];
    return column ? { ...task, column } : task;
  });
}

export function restoreTask(tasks: Task[], task: Task, index: number): Task[] {
  return tasks.toSpliced(index, 0, task);
}

export function readTasks(saved: unknown): Task[] | null {
  if (typeof saved !== "object" || saved === null || !("tasks" in saved)) return null;
  const { tasks } = saved;
  return Array.isArray(tasks) && tasks.every(isTask) ? tasks : null;
}

function isTask(value: unknown): value is Task {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "string" &&
    "title" in value &&
    typeof value.title === "string" &&
    "column" in value &&
    columns.some((column) => column === value.column)
  );
}
```

- `moveTask`: at the edge of the board, `columns[-1]` and `columns[3]` are `undefined`, so the task stays where it is.
- `toSpliced` is like `splice`, but returns a **new** array. It puts the task back at its old position.

The rules know nothing about Zustand. If you change the library one day, this file stays.

### Step 3: the store

```ts
// src/boardStore.ts
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { moveTask, readTasks, restoreTask } from "./board";
import type { Task } from "./board";

type BoardStore = {
  tasks: Task[];
  filter: string;
  lastDeleted: { task: Task; index: number } | null;
  addTask: (title: string) => void;
  move: (id: string, step: -1 | 1) => void;
  deleteTask: (id: string) => void;
  undoDelete: () => void;
  setFilter: (filter: string) => void;
};

const startTasks: Task[] = [
  { id: "1", title: "Learn Zustand", column: "doing" },
  { id: "2", title: "Build a task board", column: "todo" },
  { id: "3", title: "Learn context", column: "done" },
];

export const useBoardStore = create<BoardStore>()(
  persist(
    (set) => ({
      tasks: startTasks,
      filter: "",
      lastDeleted: null,

      addTask: (title) =>
        set((state) => ({
          tasks: [...state.tasks, { id: crypto.randomUUID(), title, column: "todo" }],
        })),

      move: (id, step) => set((state) => ({ tasks: moveTask(state.tasks, id, step) })),

      deleteTask: (id) =>
        set((state) => {
          const index = state.tasks.findIndex((task) => task.id === id);
          if (index === -1) return state;
          return {
            tasks: state.tasks.toSpliced(index, 1),
            lastDeleted: { task: state.tasks[index], index },
          };
        }),

      undoDelete: () =>
        set((state) => {
          if (!state.lastDeleted) return state;
          const { task, index } = state.lastDeleted;
          return { tasks: restoreTask(state.tasks, task, index), lastDeleted: null };
        }),

      setFilter: (filter) => set({ filter }),
    }),
    {
      name: "course:board",
      partialize: ({ tasks }) => ({ tasks }),
      merge: (saved, current) => ({ ...current, tasks: readTasks(saved) ?? current.tasks }),
    },
  ),
);
```

Each function is short, because the rules are in `board.ts`. Returning the old `state` means "no change", and no component renders.

### Step 4: the components

```css
/* src/board.css */
.board {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 12px;
  align-items: start;
}

.column ul {
  list-style: none;
  margin: 0;
  padding: 0;
}
```

```tsx
// src/TaskCard.tsx
import { columns } from "./board";
import type { Task } from "./board";
import { useBoardStore } from "./boardStore";

function TaskCard({ task }: { task: Task }) {
  const move = useBoardStore((state) => state.move);
  const deleteTask = useBoardStore((state) => state.deleteTask);
  const position = columns.indexOf(task.column);

  return (
    <li className="card">
      <div>{task.title}</div>
      <button
        aria-label={`Move ${task.title} left`}
        disabled={position === 0}
        onClick={() => move(task.id, -1)}
      >
        ←
      </button>
      <button
        aria-label={`Move ${task.title} right`}
        disabled={position === columns.length - 1}
        onClick={() => move(task.id, 1)}
      >
        →
      </button>
      <button aria-label={`Delete ${task.title}`} onClick={() => deleteTask(task.id)}>
        ✕
      </button>
    </li>
  );
}

export default TaskCard;
```

```tsx
// src/BoardColumn.tsx
import { useShallow } from "zustand/react/shallow";
import TaskCard from "./TaskCard";
import { columnTitles } from "./board";
import type { ColumnId } from "./board";
import { useBoardStore } from "./boardStore";

function BoardColumn({ id }: { id: ColumnId }) {
  const tasks = useBoardStore(
    useShallow((state) => {
      const text = state.filter.trim().toLowerCase();
      return state.tasks.filter(
        (task) => task.column === id && task.title.toLowerCase().includes(text),
      );
    }),
  );

  return (
    <section className="column" aria-label={columnTitles[id]}>
      <h4>
        {columnTitles[id]} ({tasks.length})
      </h4>
      <ul>
        {tasks.map((task) => (
          <TaskCard key={task.id} task={task} />
        ))}
      </ul>
    </section>
  );
}

export default BoardColumn;
```

`filter` creates a new array, so `useShallow` is necessary. It compares the tasks inside. When a task moves from "To do" to "In progress", the column "Done" doesn't render, because its tasks are the same objects.

```tsx
// src/BoardDemo.tsx
import type { SubmitEvent } from "react";
import BoardColumn from "./BoardColumn";
import { columns } from "./board";
import { useBoardStore } from "./boardStore";
import "./board.css";

function NewTaskForm() {
  const addTask = useBoardStore((state) => state.addTask);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const title = String(new FormData(form).get("title")).trim();
    if (title === "") return;
    addTask(title);
    form.reset();
  }

  return (
    <form onSubmit={handleSubmit}>
      <input name="title" aria-label="New task" placeholder="New task" />
      <button>Add</button>
    </form>
  );
}

function FilterField() {
  const filter = useBoardStore((state) => state.filter);
  const setFilter = useBoardStore((state) => state.setFilter);
  return (
    <label>
      Filter{" "}
      <input
        type="search"
        value={filter}
        onChange={(event) => setFilter(event.target.value)}
      />
    </label>
  );
}

function UndoMessage() {
  const title = useBoardStore((state) => state.lastDeleted?.task.title);
  const undoDelete = useBoardStore((state) => state.undoDelete);
  return (
    <p role="status">
      {title !== undefined && (
        <>
          "{title}" was deleted. <button onClick={undoDelete}>Undo</button>
        </>
      )}
    </p>
  );
}

function BoardDemo() {
  return (
    <>
      <NewTaskForm />
      <FilterField />
      <div className="board">
        {columns.map((id) => (
          <BoardColumn key={id} id={id} />
        ))}
      </div>
      <UndoMessage />
    </>
  );
}

export default BoardDemo;
```

A controlled field works well with Zustand: the store changes immediately. With `useSearchParams` it was different (Lesson 87).

The element with `role="status"` is always on the page, and only its content changes. Otherwise many screen readers don't announce the message.

### Step 5: tests

```ts
// src/board.test.ts
// @vitest-environment jsdom
import { beforeEach, expect, it } from "vitest";
import { moveTask, readTasks } from "./board";
import type { Task } from "./board";
import { useBoardStore } from "./boardStore";

const store = () => useBoardStore.getState();

beforeEach(() => {
  useBoardStore.setState(useBoardStore.getInitialState(), true);
});

it("moves a task, but never out of the board", () => {
  const tasks: Task[] = [{ id: "1", title: "A", column: "doing" }];

  expect(moveTask(tasks, "1", 1)[0].column).toBe("done");
  expect(moveTask(moveTask(tasks, "1", 1), "1", 1)[0].column).toBe("done");
  expect(tasks[0].column).toBe("doing");
});

it("puts a deleted task back at its old position", () => {
  const before = store().tasks.map((task) => task.id);
  store().deleteTask("2");
  expect(store().tasks).toHaveLength(2);

  store().undoDelete();
  expect(store().tasks.map((task) => task.id)).toEqual(before);
});

it("adds new tasks to the first column", () => {
  store().addTask("Write tests");

  expect(store().tasks.at(-1)).toMatchObject({ title: "Write tests", column: "todo" });
});

it("refuses broken data", () => {
  expect(readTasks({ tasks: [{ id: "1", title: "A", column: "later" }] })).toBeNull();
  expect(readTasks(null)).toBeNull();
});
```

### Improvements

1. **Easy:** a button "Delete all done tasks".
2. **Easy:** a color for each priority.
3. **Medium:** edit the title of a task with a double click.
4. **Medium:** undo several steps. Hint: `lastDeleted` becomes a list.
5. **Difficult:** move cards by dragging. Look at the library `dnd-kit`, and keep the buttons for keyboard users.
6. **Difficult:** write the same store with Redux Toolkit. `board.ts` and most of the components can stay.

## Chapter 3 review

**Key takeaways**

- Zustand is a hook with data and functions. Use it with a selector.
- `persist` saves the state. Choose what is saved, and check what is loaded.
- `useShallow` is needed when a selector creates an object or an array.
- The best tool is the smallest one that solves your problem.

**Terminology**

| Term | Meaning |
| --- | --- |
| Persist | Save the state, so that it survives a reload |
| Rehydrate | Load the saved state into the store |
| Migration | Changing old saved data into the new format |
| Shallow comparison | Comparing the content of an object, one level deep |

**Knowledge assessment**

1. What is the disadvantage of `useCartStore()` without a selector?
2. Which data must never be saved with `persist`?
3. When is Redux Toolkit a better choice than Zustand?
4. Your app needs a list of customers from a server. Zustand or not?

::: details Show the answers
1. The component renders after every change of the store.
2. Tokens, passwords and personal data.
3. With a large team and complex state, if you need the history of all actions, or if the project already uses it.
4. No. TanStack Query, because it is server data.
:::

## Module 9 is complete

You can now decide where each piece of data belongs, and you know the most common tools for it. In Module 10, your apps become beautiful: CSS Modules, Tailwind, Material UI, responsive design and accessibility.
