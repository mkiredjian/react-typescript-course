# Lesson 175: Project 5, a full-stack app: plan and data

Module 15, Project 5. The goal is to plan a complete application: frontend, REST API, database, login, tests and deployment.

<DemoFrame name="l179-1/TeamDemo" sizes fixedHeight minHeight="640" reuse />

This is the finished app, a task board for teams. In this demo, the **real API code** runs inside your browser, only with a different storage. Log in with one of these accounts. The password is always `demo-password`:

| Email | Situation |
| --- | --- |
| `anna@example.com` | Owns the board "Website" |
| `ben@example.com` | Is a member of "Website" |

You can also create your own account here. Everything is forgotten after a reload.

| Lesson | Content |
| --- | --- |
| 175 | Plan, shared rules, database |
| 176 | The data layer |
| 177 | The REST API with login |
| 178 | The frontend: login and boards |
| 179 | The task board |
| 180 | End-to-end tests, Docker, going online |

## 1. Requirements

1. People can register, log in and log out.
2. A person creates boards, and invites others by email.
3. A board has tasks in three columns: To do, Doing, Done.
4. A task has a title, a description, a person and a date.
5. Tasks can be moved. The screen reacts immediately.
6. **Only members see a board.** Others can't even find out that it exists.
7. If two people edit the same task, nothing is overwritten silently.

**Not part of it:** email messages, password reset, files, comments. They are suggestions for later.

## 2. Architecture

```text
┌─────────── Browser ───────────┐        ┌──────────────── Server (Node.js) ───────────────┐
│ React                         │        │                                                 │
│  components                   │  JSON  │  routes ──► Store (interface) ──► SQLite        │
│     │                         │ ─────► │  login,       │                                 │
│  TanStack Query ── http.ts ───┼────────┤  rights       └──► memory (tests, demo)         │
└───────────────┬───────────────┘        └──────┬──────────────────────────────────────────┘
                └────────── shared/schemas.ts ──┘
                       the same rules on both sides
```

| Part | Decision | Reason |
| --- | --- | --- |
| Language | TypeScript everywhere | Types and rules are written once |
| Server | **Hono** | Small, uses the web standards `Request` and `Response` |
| Database | **SQLite**, built into Node.js | A real SQL database in one file. No installation |
| Login | Session cookie | One website, one server (Lesson 148) |
| Frontend | React, React Router, TanStack Query, React Hook Form, Tailwind | As in Project 4 |
| Deployment | One Docker container | The server also delivers the frontend |

**Why not Spring Boot?** For you, it would be the natural choice, and everything in this project can be built with it. Here, we stay in one language, so that you see what "full-stack TypeScript" means. Each lesson says how the same thing is called in Spring. And as an extra, [Module 16](/module-16/lesson-181) builds the same API with Spring Boot.

**Is SQLite good enough?** For an internal tool with some hundred users, yes. It is limited to **one** server, because the database is a file on its disk. If you need several servers, you take PostgreSQL. Thanks to the `Store` interface, only one file changes then.

::: warning Version
The module `node:sqlite` is a "release candidate" in Node.js 26: almost finished, but small changes are possible. If you want to be careful, use the package `better-sqlite3`. Its commands are almost the same.

The newest documentation calls the class `Database`. The older name `DatabaseSync` still works, and at the moment (December 2026), the types in `@types/node` know only this one. So we use it.
:::

## 3. Folders

```text
teamboard/
├── shared/
│   └── schemas.ts          rules and types for both sides
├── server/
│   ├── main.ts             starts everything
│   ├── app.ts              builds the API
│   ├── config.ts           settings from outside
│   ├── http.ts             errors and reading the body
│   ├── auth/               passwords, sessions, limiter, types
│   ├── routes/             auth.ts, boards.ts, tasks.ts
│   └── store/              store.ts, sqliteStore.ts, memoryStore.ts, migrations.ts
├── src/
│   ├── main.tsx
│   ├── app/                routes, frame
│   ├── features/
│   │   ├── auth/
│   │   └── boards/
│   ├── ui/  lib/           from Project 4
│   └── mocks/              demo and tests
├── e2e/
├── Dockerfile
├── vite.config.ts
└── package.json
```

**The most important border:** `src` never imports from `server`, and `server` never imports from `src`. Both may use `shared`. If the browser imported something from `server`, your database code could end up in the public JavaScript file. (The folder `mocks` is an exception, because it isn't a part of the build.)

## 4. Set it up

```powershell
npm create vite@latest teamboard -- --template react-ts
cd teamboard
npm install hono @hono/node-server zod react-router @tanstack/react-query react-hook-form @hookform/resolvers zustand
npm install tailwindcss @tailwindcss/vite
npm install --save-dev @types/node vitest jsdom @testing-library/react @testing-library/dom @testing-library/user-event @testing-library/jest-dom @playwright/test @axe-core/playwright
```

Node.js runs TypeScript files directly: it removes the types. For this, there are two rules, and both are already active in a new Vite project:

- Imports on the server need the ending: `import { ... } from "./app.ts"`.
- No `enum`, and no `private` in constructor parameters (Lesson 41).

So that `tsc -b` also checks the server, add a file and mention it in `tsconfig.json`:

```json
// tsconfig.server.json
{
  "compilerOptions": {
    "target": "es2024",
    "lib": ["ES2024"],
    "module": "nodenext",
    "types": ["node"],
    "strict": true,
    "noEmit": true,
    "tsBuildInfoFile": "./node_modules/.tmp/tsconfig.server.tsbuildinfo",
    "allowImportingTsExtensions": true,
    "verbatimModuleSyntax": true,
    "erasableSyntaxOnly": true,
    "noUnusedLocals": true,
    "skipLibCheck": true
  },
  "include": ["server", "shared"]
}
```

```json
// tsconfig.json
{
  "files": [],
  "references": [
    { "path": "./tsconfig.app.json" },
    { "path": "./tsconfig.node.json" },
    { "path": "./tsconfig.server.json" }
  ]
}
```

```json
"scripts": {
  "dev:api": "node --watch server/main.ts",
  "dev": "vite",
  "build": "tsc -b && vite build",
  "start": "node server/main.ts",
  "test": "vitest run",
  "test:e2e": "playwright test"
}
```

## 5. The shared rules

This file is the agreement between both sides. It answers: what does a task look like, and what is allowed?

```ts
// shared/schemas.ts
import { z } from "zod";

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Please enter an email address like name@mail.com"));

/** An empty form field means "nothing". */
const emptyToNull = z.literal("").transform(() => null);

// ---------- What the browser sends ----------

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Please enter at least 2 characters").max(60),
  email,
  password: z.string().min(10, "Please use at least 10 characters").max(200),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Please enter your password").max(200),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const boardInputSchema = z.object({
  name: z.string().trim().min(1, "Please enter a name").max(60),
});

export const memberInputSchema = z.object({ email });

export const taskInputSchema = z.object({
  title: z.string().trim().min(1, "Please enter a title").max(120),
  description: z.string().trim().max(2000),
  assigneeId: z.union([emptyToNull, z.uuid(), z.null()]),
  dueDate: z.union([emptyToNull, z.iso.date(), z.null()]),
});
export type TaskInput = z.infer<typeof taskInputSchema>;

export const taskChangeSchema = taskInputSchema.extend({ version: z.number().int() });

export const taskStatuses = ["todo", "doing", "done"] as const;
export type TaskStatus = (typeof taskStatuses)[number];
export const statusInputSchema = z.object({ status: z.enum(taskStatuses) });

// ---------- What the server answers ----------

export const userSchema = z.object({ id: z.string(), name: z.string(), email: z.string() });
export type User = z.infer<typeof userSchema>;

export const boardSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  ownerId: z.string(),
  openTasks: z.number(),
});
export type BoardSummary = z.infer<typeof boardSummarySchema>;

export const boardSchema = z.object({
  id: z.string(),
  name: z.string(),
  ownerId: z.string(),
  members: z.array(userSchema),
});
export type Board = z.infer<typeof boardSchema>;

export const taskSchema = z.object({
  id: z.string(),
  boardId: z.string(),
  title: z.string(),
  description: z.string(),
  status: z.enum(taskStatuses),
  assigneeId: z.string().nullable(),
  dueDate: z.string().nullable(),
  version: z.number(),
});
export type Task = z.infer<typeof taskSchema>;
```

**Step by step:**

1. **The form and the API use the same `taskInputSchema`.** If you allow longer titles tomorrow, you change one number, and both sides know it.
2. **`userSchema` has no password.** What isn't in this schema can't be sent by accident (Lesson 146).
3. **`.trim().toLowerCase()`** happens before the check. Without it, "Anna@Mail.com" and "anna@mail.com" would be two accounts.
4. **`emptyToNull`**: a `<select>` and a date field give an empty text if nothing was chosen. In the database, we want `NULL`.
5. **A long password instead of a complicated one.** At least 10 characters, and no rule about special characters. Current recommendations say the same: length helps more than `P@ssw0rd!`.
6. **`max(200)` for the password** also has a reason: calculating with a password of 5 MB would keep the server busy.

## 6. The database

```text
users ──────┐            boards                     tasks
 id         ├──────────► owner_id                    id
 email      │             id ◄────────────────────── board_id
 password_  │              ▲                         assignee_id ──► users
   hash     │              │                         version
            │        board_members
sessions    ├──────► user_id, board_id
 token_hash │
 user_id ───┘
```

Tables change during the life of an app. So we don't write "create all tables", but a list of **migrations**. Each one runs exactly once, in this order. In Java, you know this from Flyway or Liquibase:

```ts
// server/store/migrations.ts
import type { DatabaseSync } from "node:sqlite";

/** Never change an old entry. Add a new one at the end. */
const migrations = [
  `
  CREATE TABLE users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL
  ) STRICT;

  CREATE TABLE sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  ) STRICT;

  CREATE TABLE boards (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    owner_id TEXT NOT NULL REFERENCES users(id)
  ) STRICT;

  CREATE TABLE board_members (
    board_id TEXT NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    PRIMARY KEY (board_id, user_id)
  ) STRICT;
  CREATE INDEX members_by_user ON board_members(user_id);

  CREATE TABLE tasks (
    id TEXT PRIMARY KEY,
    board_id TEXT NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('todo', 'doing', 'done')),
    assignee_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    due_date TEXT,
    version INTEGER NOT NULL DEFAULT 1
  ) STRICT;
  CREATE INDEX tasks_by_board ON tasks(board_id);
  `,
];

/** Brings the database to the newest state. */
export function migrate(db: DatabaseSync) {
  const row = db.prepare("PRAGMA user_version").get();
  const current = Number(row?.user_version);

  for (let version = current; version < migrations.length; version++) {
    db.exec("BEGIN");
    try {
      db.exec(migrations[version]);
      db.exec(`PRAGMA user_version = ${version + 1}`);
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }
}
```

- **`user_version`** is a number that SQLite saves in the file. It says which migrations have already run.
- **`BEGIN` ... `COMMIT`**: either the whole migration works, or nothing changes.
- **`UNIQUE`, `CHECK`, `REFERENCES`**: the database checks too. It is the last protection, if the code has a bug.
- **`STRICT`**: without this word, SQLite would accept the text "hello" in a number column.
- **`ON DELETE CASCADE`**: if a board is deleted, its tasks disappear too.
- **The indexes** are for the questions that we ask often: "Which boards does this person have?" and "Which tasks does this board have?".

## 7. The API

| Request | Answer |
| --- | --- |
| `POST /api/auth/register`, `POST /api/auth/login` | The user, and a cookie |
| `POST /api/auth/logout` | 204 |
| `GET /api/auth/me` | The user, or 401 |
| `GET /api/boards`, `POST /api/boards` | My boards, a new board |
| `GET /api/boards/:id`, `DELETE /api/boards/:id` | One board with its members. Deleting: only the owner |
| `POST /api/boards/:id/members` | Invite somebody. Only the owner |
| `GET`, `POST /api/boards/:id/tasks` | The tasks, a new task |
| `PUT`, `DELETE /api/boards/:id/tasks/:taskId` | Change (with `version`), delete |
| `PUT /api/boards/:id/tasks/:taskId/status` | Move |

**Why is moving a request of its own?** Editing a text needs the protection with `version`. Moving doesn't: if two people move the same task, the last one simply wins, and nobody loses any work. So moving never fails because of a conflict.

## Before you continue

Think about these questions, and compare your answers with the next two lessons:

1. How do you save a password so that even an administrator can't read it?
2. A stranger guesses the id of a board. What should the server answer: 403 or 404?
3. How do you test code that uses a database?
