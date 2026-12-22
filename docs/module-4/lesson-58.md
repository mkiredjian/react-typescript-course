# Lesson 58: Project 1, a to-do application

Module 4, final project. You build a complete app with everything from this module. Your tasks stay saved, even after you close the browser.

<LiveDemo name="l58-1/App" />

This is the finished app. Try to add, edit, complete and delete tasks, then reload the page.

## 1. Requirements

- Add a task. Empty texts are not accepted.
- Mark a task as done.
- Edit the title of a task.
- Delete a task.
- Filter: all, active or done.
- Show how many tasks are left.
- Save the tasks in the browser.

**Try to build it yourself first**, at least the adding and deleting. Then compare.

## 2. Architecture

First, find the components:

```text
App                 owns the tasks and the filter
├── TaskForm        text field and "Add" button
├── FilterBar       three buttons
└── TaskItem        one task (repeated)
```

Then ask of each piece of data: is it state, and where does it live?

| Data | Where? | Why? |
| --- | --- | --- |
| The list of tasks | State in `App` | All components need it |
| The filter | State in `App` | `FilterBar` changes it, and the list uses it |
| The text of a new task | State in `TaskForm` | Nobody else needs unfinished text |
| Whether a task is being edited | State in `TaskItem` | Only this task cares |
| Visible tasks, number of open tasks | **Calculated** | They follow from tasks and filter |

## 3. Folder structure

Create a new project with `npm create vite@latest todo`, using React and TypeScript. Then delete the content of `src`, except `main.tsx`.

```text
src/
├── main.tsx        (unchanged from Vite)
├── index.css       (can be empty)
├── App.css
├── App.tsx
├── FilterBar.tsx
├── TaskForm.tsx
├── TaskItem.tsx
├── storage.ts      saving and loading
├── tasks.ts        types and pure functions
└── tasks.test.ts   tests
```

Eight small files don't need subfolders. We add folders in later projects, when they help.

## 4. Implementation

### Step 1: the data and the logic

```ts
// src/tasks.ts
export type Task = {
  id: string;
  title: string;
  isDone: boolean;
};

export const FILTERS = ["all", "active", "done"] as const;
export type Filter = (typeof FILTERS)[number];

export function addTask(tasks: Task[], title: string): Task[] {
  return [...tasks, { id: crypto.randomUUID(), title, isDone: false }];
}

export function updateTask(
  tasks: Task[],
  id: string,
  changes: Partial<Omit<Task, "id">>,
): Task[] {
  return tasks.map((task) => (task.id === id ? { ...task, ...changes } : task));
}

export function removeTask(tasks: Task[], id: string): Task[] {
  return tasks.filter((task) => task.id !== id);
}

export function filterTasks(tasks: Task[], filter: Filter): Task[] {
  if (filter === "active") return tasks.filter((task) => !task.isDone);
  if (filter === "done") return tasks.filter((task) => task.isDone);
  return tasks;
}
```

There is no React in this file. All functions are pure: they receive a list and return a new one. This makes them easy to understand and to test.

- `crypto.randomUUID()` creates a unique id. Browsers offer it on `localhost` and on `https` pages.
- `Partial<Omit<Task, "id">>` allows a change of the title, of `isDone`, or of both, but never of the id.

### Step 2: saving

```ts
// src/storage.ts
import type { Task } from "./tasks";

const STORAGE_KEY = "todo-tasks";

function isTask(value: unknown): value is Task {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "string" &&
    "title" in value &&
    typeof value.title === "string" &&
    "isDone" in value &&
    typeof value.isDone === "boolean"
  );
}

export function loadTasks(): Task[] {
  try {
    const text = localStorage.getItem(STORAGE_KEY);
    if (text === null) return [];

    const data: unknown = JSON.parse(text);
    return Array.isArray(data) ? data.filter(isTask) : [];
  } catch {
    return [];
  }
}

export function saveTasks(tasks: Task[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    console.error("The tasks could not be saved.");
  }
}
```

**`localStorage`** is a small store in the browser. It keeps text under a name, also after a restart.

- It can only store text, so we use `JSON.stringify` and `JSON.parse`.
- `getItem` returns `null` if nothing has been saved yet.
- **We don't trust the saved data.** The user could change it, or an older version of the app may have saved another shape. `isTask` keeps only correct tasks (Lesson 36).
- `try/catch` is needed, because storage can be full or blocked.

Never store passwords or other secrets in `localStorage`. Every script on the page can read it.

### Step 3: the form

```tsx
// src/TaskForm.tsx
import { useState } from "react";
import type { SubmitEvent } from "react";

type TaskFormProps = {
  onAdd: (title: string) => void;
};

function TaskForm({ onAdd }: TaskFormProps) {
  const [title, setTitle] = useState("");

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedTitle = title.trim();
    if (trimmedTitle === "") return;

    onAdd(trimmedTitle);
    setTitle("");
  }

  return (
    <form onSubmit={handleSubmit} className="task-form">
      <input
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        placeholder="What do you need to do?"
        aria-label="New task"
      />
      <button type="submit">Add</button>
    </form>
  );
}

export default TaskForm;
```

The form doesn't know what happens to a task. It only calls `onAdd` and empties its field. Because we use a form, Enter works too.

### Step 4: one task

```tsx
// src/TaskItem.tsx
import { useState } from "react";
import type { SubmitEvent } from "react";
import type { Task } from "./tasks";

type TaskItemProps = {
  task: Task;
  onToggle: () => void;
  onRename: (title: string) => void;
  onDelete: () => void;
};

function TaskItem({ task, onToggle, onRename, onDelete }: TaskItemProps) {
  const [draft, setDraft] = useState<string | null>(null);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    const title = draft?.trim() ?? "";
    if (title !== "") onRename(title);
    setDraft(null);
  }

  if (draft !== null) {
    return (
      <li className="task">
        <form onSubmit={handleSubmit} className="task-form">
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") setDraft(null);
            }}
            aria-label={`Edit ${task.title}`}
            autoFocus
          />
          <button type="submit">Save</button>
          <button type="button" onClick={() => setDraft(null)}>
            Cancel
          </button>
        </form>
      </li>
    );
  }

  return (
    <li className="task">
      <label className={task.isDone ? "task-title done" : "task-title"}>
        <input type="checkbox" checked={task.isDone} onChange={onToggle} />
        {task.title}
      </label>
      <button onClick={() => setDraft(task.title)} aria-label={`Edit ${task.title}`}>
        Edit
      </button>
      <button onClick={onDelete} aria-label={`Delete ${task.title}`}>
        Delete
      </button>
    </li>
  );
}

export default TaskItem;
```

**The idea behind `draft`:** one state describes two things.

- `null`: we are not editing.
- A text: we are editing, and this is the current text.

With two states, `isEditing` and `text`, they could contradict each other.

- "Cancel" has `type="button"`. Without it, the button would submit the form.
- Escape cancels, which is what users expect.
- `aria-label` includes the title. Otherwise a screen reader would read "Edit, Delete, Edit, Delete" without saying which task.

### Step 5: the filter

```tsx
// src/FilterBar.tsx
import { FILTERS } from "./tasks";
import type { Filter } from "./tasks";

const labels: Record<Filter, string> = {
  all: "All",
  active: "Active",
  done: "Done",
};

type FilterBarProps = {
  value: Filter;
  onChange: (filter: Filter) => void;
};

function FilterBar({ value, onChange }: FilterBarProps) {
  return (
    <div className="filter-bar">
      {FILTERS.map((filter) => (
        <button
          key={filter}
          onClick={() => onChange(filter)}
          aria-pressed={filter === value}
        >
          {labels[filter]}
        </button>
      ))}
    </div>
  );
}

export default FilterBar;
```

The buttons come from the array `FILTERS`. If you add a filter there, TypeScript asks for its label.

### Step 6: putting it together

```tsx
// src/App.tsx
import { useState } from "react";
import FilterBar from "./FilterBar";
import TaskForm from "./TaskForm";
import TaskItem from "./TaskItem";
import { loadTasks, saveTasks } from "./storage";
import { addTask, filterTasks, removeTask, updateTask } from "./tasks";
import type { Filter, Task } from "./tasks";
import "./App.css";

function App() {
  const [tasks, setTasks] = useState<Task[]>(loadTasks);
  const [filter, setFilter] = useState<Filter>("all");

  const visibleTasks = filterTasks(tasks, filter);
  const openCount = filterTasks(tasks, "active").length;

  function changeTasks(nextTasks: Task[]) {
    setTasks(nextTasks);
    saveTasks(nextTasks);
  }

  return (
    <main className="todo">
      <h1>My tasks</h1>

      <TaskForm onAdd={(title) => changeTasks(addTask(tasks, title))} />
      <FilterBar value={filter} onChange={setFilter} />

      {visibleTasks.length === 0 ? (
        <p>{tasks.length === 0 ? "No tasks yet. Add your first one!" : "Nothing here."}</p>
      ) : (
        <ul className="task-list">
          {visibleTasks.map((task) => (
            <TaskItem
              key={task.id}
              task={task}
              onToggle={() =>
                changeTasks(updateTask(tasks, task.id, { isDone: !task.isDone }))
              }
              onRename={(title) => changeTasks(updateTask(tasks, task.id, { title }))}
              onDelete={() => changeTasks(removeTask(tasks, task.id))}
            />
          ))}
        </ul>
      )}

      <p>
        {openCount} {openCount === 1 ? "task" : "tasks"} left
      </p>
    </main>
  );
}

export default App;
```

**What to notice:**

- `useState<Task[]>(loadTasks)` has **no parentheses** after `loadTasks`. React calls it once, at the start (Lesson 52).
- `changeTasks` changes the state and saves in one place. Every action goes through it, so saving can't be forgotten.
- `visibleTasks` and `openCount` are calculated in each render.
- There are two different empty messages: one for a new user, and one for an empty filter.

### Step 7: a little style

```css
/* src/App.css */
.todo {
  max-width: 32rem;
  margin: 2rem auto;
  padding: 0 1rem;
  font-family: system-ui, sans-serif;
}

.task-form,
.task,
.filter-bar {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}

.task-form {
  flex: 1;
}

.task-form input {
  flex: 1;
  min-width: 0;
  padding: 0.5rem;
}

.filter-bar {
  margin: 1rem 0;
}

.filter-bar button[aria-pressed="true"] {
  font-weight: bold;
  text-decoration: underline;
}

.task-list {
  list-style: none;
  padding: 0;
}

.task {
  padding: 0.5rem 0;
  border-bottom: 1px solid #ddd;
}

.task-title {
  flex: 1;
  overflow-wrap: anywhere;
}

.done {
  color: #6b6b6b;
  text-decoration: line-through;
}
```

`display: flex` puts elements next to each other. Module 10 teaches layout in detail.

## 5. Run the project

```powershell
npm install
npm run dev
```

Before you publish it, run `npm run build` to check all types.

## 6. Test it

Install Vitest, a test tool that works well with Vite:

```powershell
npm install --save-dev vitest
```

```ts
// src/tasks.test.ts
import { describe, expect, it } from "vitest";
import { addTask, filterTasks, removeTask, updateTask } from "./tasks";
import type { Task } from "./tasks";

const tasks: Task[] = [
  { id: "1", title: "Learn props", isDone: true },
  { id: "2", title: "Learn state", isDone: false },
];

describe("tasks", () => {
  it("adds an open task at the end", () => {
    const result = addTask(tasks, "Build an app");

    expect(result).toHaveLength(3);
    expect(result[2]).toMatchObject({ title: "Build an app", isDone: false });
  });

  it("changes only the matching task", () => {
    const result = updateTask(tasks, "2", { isDone: true });

    expect(result[1].isDone).toBe(true);
    expect(result[0]).toBe(tasks[0]);
  });

  it("doesn't change the original list", () => {
    removeTask(tasks, "1");
    updateTask(tasks, "2", { title: "Changed" });

    expect(tasks).toHaveLength(2);
    expect(tasks[1].title).toBe("Learn state");
  });

  it("filters by status", () => {
    expect(filterTasks(tasks, "active").map((task) => task.id)).toEqual(["2"]);
    expect(filterTasks(tasks, "done").map((task) => task.id)).toEqual(["1"]);
    expect(filterTasks(tasks, "all")).toHaveLength(2);
  });
});
```

Run `npx vitest run`:

```text
 Test Files  1 passed (1)
      Tests  4 passed (4)
```

- `describe` groups tests, and `it` is one test. The text says what should happen.
- `expect(...).toBe(...)` compares, similar to `assertEquals` in JUnit.
- The third test protects our most important rule: no mutation.

**Also check by hand:**

1. Add a task that contains only spaces. Nothing should happen.
2. Edit a task and press Escape. The old title should stay.
3. Choose "Active" and complete a task. It should disappear from the list.
4. Reload the page. Everything should still be there.

## 7. Common bugs

| Problem | Cause |
| --- | --- |
| The page reloads when you add a task | `event.preventDefault()` is missing |
| "Cancel" saves the change | `type="button"` is missing |
| Tasks disappear after a reload | `saveTasks` isn't called for this action |
| `Too many re-renders` | `onClick={onDelete()}` instead of `onClick={onDelete}` |
| Editing one task shows the text of another | The `key` is the index, not the id |

## 8. Improvements

Try these yourself:

1. **Easy:** add a button "Delete all done tasks".
2. **Easy:** don't allow two tasks with the same title.
3. **Medium:** add a priority (low, normal, high) and sort by it.
4. **Medium:** add a due date and mark late tasks in red.
5. **Difficult:** add an "Undo" button after deleting. Hint: immutable updates mean that the old list still exists, so you only have to remember it.

::: details Hint for improvement 1
```tsx
<button onClick={() => changeTasks(filterTasks(tasks, "active"))}>
  Delete all done tasks
</button>
```

The function already exists. Keeping the active tasks is the same as deleting the done ones.
:::

## Module 4 is complete

You have built a real React application with typed props, state, forms, communication between components and tests. In Module 5, you will learn the other hooks.
