# Lesson 176: Project 5, the data layer

Module 15, Project 5. The goal is to put all database access behind one interface, and to prove that it works.

## 1. The interface

The API must not know SQL. It only says **what** it needs:

```ts
// server/store/store.ts
import type {
  Board,
  BoardSummary,
  Task,
  TaskInput,
  TaskStatus,
  User,
} from "../../shared/schemas.ts";

export type NewUser = { name: string; email: string; passwordHash: string };
export type UserWithPassword = User & { passwordHash: string };

export type Store = {
  /** null: this email is already used. */
  createUser: (user: NewUser) => Promise<User | null>;
  findUserByEmail: (email: string) => Promise<UserWithPassword | null>;

  createSession: (tokenHash: string, userId: string, expiresAt: number) => Promise<void>;
  findSessionUser: (tokenHash: string, now: number) => Promise<User | null>;
  deleteSession: (tokenHash: string) => Promise<void>;

  listBoards: (userId: string) => Promise<BoardSummary[]>;
  /** null: doesn't exist, or this user is not a member. */
  findBoard: (boardId: string, userId: string) => Promise<Board | null>;
  createBoard: (name: string, ownerId: string) => Promise<BoardSummary>;
  deleteBoard: (boardId: string) => Promise<void>;
  addMember: (boardId: string, userId: string) => Promise<void>;

  listTasks: (boardId: string) => Promise<Task[]>;
  createTask: (boardId: string, input: TaskInput) => Promise<Task>;
  updateTask: (
    boardId: string,
    taskId: string,
    version: number,
    input: TaskInput,
  ) => Promise<Task | "conflict" | null>;
  moveTask: (boardId: string, taskId: string, status: TaskStatus) => Promise<Task | null>;
  deleteTask: (boardId: string, taskId: string) => Promise<boolean>;
};
```

In Spring, this is a `Repository`. Three decisions are worth a closer look:

1. **`findBoard` needs the user.** There is no function that returns a board without this question. So nobody can forget the check. The safest check is the one that can't be left out.
2. **`updateTask` needs the board too.** Otherwise, somebody could take a task id from a foreign board and send it with their own board id.
3. **Every function returns a `Promise`**, although our SQLite works without waiting. PostgreSQL would need it, and then nothing else has to change.

## 2. SQLite

```ts
// server/store/sqliteStore.ts
import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { z } from "zod";
import { boardSummarySchema, taskSchema, userSchema } from "../../shared/schemas.ts";
import { migrate } from "./migrations.ts";
import type { Store } from "./store.ts";

const TASK_COLUMNS = `
  id, board_id AS boardId, title, description, status,
  assignee_id AS assigneeId, due_date AS dueDate, version`;

const userWithPasswordSchema = userSchema.extend({ passwordHash: z.string() });

export function createSqliteStore(file: string): Store & { close: () => void } {
  const db = new DatabaseSync(file, { timeout: 5000 });
  db.exec("PRAGMA journal_mode = WAL");
  migrate(db);

  const sql = {
    insertUser: db.prepare(
      `INSERT INTO users (id, name, email, password_hash) VALUES (?, ?, ?, ?)
       ON CONFLICT (email) DO NOTHING`,
    ),
    findUser: db.prepare(
      "SELECT id, name, email, password_hash AS passwordHash FROM users WHERE email = ?",
    ),
    insertSession: db.prepare(
      "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)",
    ),
    findSession: db.prepare(
      `SELECT users.id, users.name, users.email
       FROM sessions JOIN users ON users.id = sessions.user_id
       WHERE token_hash = ? AND expires_at > ?`,
    ),
    deleteSession: db.prepare("DELETE FROM sessions WHERE token_hash = ?"),
    deleteOldSessions: db.prepare("DELETE FROM sessions WHERE expires_at <= ?"),
    listBoards: db.prepare(
      `SELECT boards.id, boards.name, boards.owner_id AS ownerId,
         (SELECT COUNT(*) FROM tasks WHERE board_id = boards.id AND status <> 'done') AS openTasks
       FROM boards JOIN board_members ON board_members.board_id = boards.id
       WHERE board_members.user_id = ?
       ORDER BY boards.name COLLATE NOCASE`,
    ),
    listMembers: db.prepare(
      `SELECT users.id, users.name, users.email
       FROM board_members JOIN users ON users.id = board_members.user_id
       WHERE board_id = ? ORDER BY users.name COLLATE NOCASE`,
    ),
    insertBoard: db.prepare("INSERT INTO boards (id, name, owner_id) VALUES (?, ?, ?)"),
    deleteBoard: db.prepare("DELETE FROM boards WHERE id = ?"),
    insertMember: db.prepare(
      "INSERT INTO board_members (board_id, user_id) VALUES (?, ?) ON CONFLICT DO NOTHING",
    ),
    listTasks: db.prepare(`SELECT ${TASK_COLUMNS} FROM tasks WHERE board_id = ? ORDER BY rowid`),
    findTask: db.prepare(`SELECT ${TASK_COLUMNS} FROM tasks WHERE id = ? AND board_id = ?`),
    insertTask: db.prepare(
      `INSERT INTO tasks (id, board_id, title, description, status, assignee_id, due_date)
       VALUES (?, ?, ?, ?, 'todo', ?, ?) RETURNING ${TASK_COLUMNS}`,
    ),
    updateTask: db.prepare(
      `UPDATE tasks
       SET title = ?, description = ?, assignee_id = ?, due_date = ?, version = version + 1
       WHERE id = ? AND board_id = ? AND version = ? RETURNING ${TASK_COLUMNS}`,
    ),
    moveTask: db.prepare(
      `UPDATE tasks SET status = ? WHERE id = ? AND board_id = ? RETURNING ${TASK_COLUMNS}`,
    ),
    deleteTask: db.prepare("DELETE FROM tasks WHERE id = ? AND board_id = ?"),
  };

  const parseTask = (row: unknown) => (row ? taskSchema.parse(row) : null);
  const listBoards = (userId: string) =>
    z.array(boardSummarySchema).parse(sql.listBoards.all(userId));

  return {
    createUser: async ({ name, email, passwordHash }) => {
      const id = randomUUID();
      const { changes } = sql.insertUser.run(id, name, email, passwordHash);
      return changes === 0 ? null : { id, name, email };
    },
    findUserByEmail: async (email) => {
      const row = sql.findUser.get(email);
      return row ? userWithPasswordSchema.parse(row) : null;
    },

    createSession: async (tokenHash, userId, expiresAt) => {
      sql.deleteOldSessions.run(Date.now());
      sql.insertSession.run(tokenHash, userId, expiresAt);
    },
    findSessionUser: async (tokenHash, now) => {
      const row = sql.findSession.get(tokenHash, now);
      return row ? userSchema.parse(row) : null;
    },
    deleteSession: async (tokenHash) => {
      sql.deleteSession.run(tokenHash);
    },

    listBoards: async (userId) => listBoards(userId),
    findBoard: async (boardId, userId) => {
      const board = listBoards(userId).find(({ id }) => id === boardId);
      if (!board) return null;
      const members = z.array(userSchema).parse(sql.listMembers.all(boardId));
      return { id: board.id, name: board.name, ownerId: board.ownerId, members };
    },
    createBoard: async (name, ownerId) => {
      const id = randomUUID();
      db.exec("BEGIN");
      try {
        sql.insertBoard.run(id, name, ownerId);
        sql.insertMember.run(id, ownerId);
        db.exec("COMMIT");
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
      return { id, name, ownerId, openTasks: 0 };
    },
    deleteBoard: async (boardId) => {
      sql.deleteBoard.run(boardId);
    },
    addMember: async (boardId, userId) => {
      sql.insertMember.run(boardId, userId);
    },

    listTasks: async (boardId) => z.array(taskSchema).parse(sql.listTasks.all(boardId)),
    createTask: async (boardId, { title, description, assigneeId, dueDate }) =>
      taskSchema.parse(
        sql.insertTask.get(randomUUID(), boardId, title, description, assigneeId, dueDate),
      ),
    updateTask: async (boardId, taskId, version, input) => {
      const { title, description, assigneeId, dueDate } = input;
      const updated = parseTask(
        sql.updateTask.get(title, description, assigneeId, dueDate, taskId, boardId, version),
      );
      if (updated) return updated;
      return sql.findTask.get(taskId, boardId) ? "conflict" : null;
    },
    moveTask: async (boardId, taskId, status) =>
      parseTask(sql.moveTask.get(status, taskId, boardId)),
    deleteTask: async (boardId, taskId) => sql.deleteTask.run(taskId, boardId).changes > 0,

    close: () => db.close(),
  };
}
```

**The most important parts:**

1. **Question marks, never `${email}`.** The values are sent separately, so a text like `' OR 1=1 --` stays a text. This is the protection against SQL injection, exactly like `PreparedStatement`. `TASK_COLUMNS` is inserted directly, but it is a fixed text from our own code.
2. **`version = ?` in the `WHERE` part.** Checking and changing happen in **one** step. If you first read the version and then wrote, another request could come in between.
3. **`ON CONFLICT (email) DO NOTHING`** has the same reason. "First look if the email exists, then insert" has a gap: two requests at the same moment could both find nothing.
4. **`RETURNING`** gives back the changed row, so no second question is needed.
5. **The transaction in `createBoard`:** a board without an owner as a member must never exist. Between `BEGIN` and `COMMIT`, there is no `await`. This matters, because all requests share one connection.
6. **`taskSchema.parse(row)`:** the database is a border too (Lesson 150). If somebody changes a column, you notice it here, and not in the browser.
7. **WAL** lets others read while somebody writes. And `timeout` waits up to 5 seconds if the file is busy.

`findBoard` loads all boards of a person to find one. For ten boards, this doesn't matter, and the check is written only once. For thousands, you would write an own query.

## 3. A second storage, in memory

For the tests and for the demo on this website, we write the same interface with simple arrays:

```ts
// server/store/memoryStore.ts
import type { Task, User } from "../../shared/schemas.ts";
import type { Store, UserWithPassword } from "./store.ts";

type BoardRow = { id: string; name: string; ownerId: string; memberIds: string[] };

export function createMemoryStore(): Store {
  const users: UserWithPassword[] = [];
  const sessions = new Map<string, { userId: string; expiresAt: number }>();
  let boards: BoardRow[] = [];
  let tasks: Task[] = [];

  const toUser = ({ id, name, email }: UserWithPassword): User => ({ id, name, email });
  const countOpen = (boardId: string) =>
    tasks.filter((task) => task.boardId === boardId && task.status !== "done").length;
  const findTask = (boardId: string, taskId: string) =>
    tasks.find((task) => task.id === taskId && task.boardId === boardId);
  const replace = (changed: Task) => {
    tasks = tasks.map((task) => (task.id === changed.id ? changed : task));
    return changed;
  };

  return {
    createUser: async (input) => {
      if (users.some(({ email }) => email === input.email)) return null;
      const user = { id: crypto.randomUUID(), ...input };
      users.push(user);
      return toUser(user);
    },
    findUserByEmail: async (email) => users.find((user) => user.email === email) ?? null,

    createSession: async (tokenHash, userId, expiresAt) => {
      sessions.set(tokenHash, { userId, expiresAt });
    },
    findSessionUser: async (tokenHash, now) => {
      const session = sessions.get(tokenHash);
      const user = users.find(({ id }) => id === session?.userId);
      return session && user && session.expiresAt > now ? toUser(user) : null;
    },
    deleteSession: async (tokenHash) => {
      sessions.delete(tokenHash);
    },

    listBoards: async (userId) =>
      boards
        .filter(({ memberIds }) => memberIds.includes(userId))
        .map(({ id, name, ownerId }) => ({ id, name, ownerId, openTasks: countOpen(id) }))
        .toSorted((a, b) => a.name.localeCompare(b.name)),
    findBoard: async (boardId, userId) => {
      const board = boards.find(({ id }) => id === boardId);
      if (!board?.memberIds.includes(userId)) return null;
      const members = users
        .filter(({ id }) => board.memberIds.includes(id))
        .map(toUser)
        .toSorted((a, b) => a.name.localeCompare(b.name));
      return { id: board.id, name: board.name, ownerId: board.ownerId, members };
    },
    createBoard: async (name, ownerId) => {
      const board = { id: crypto.randomUUID(), name, ownerId, memberIds: [ownerId] };
      boards = [...boards, board];
      return { id: board.id, name, ownerId, openTasks: 0 };
    },
    deleteBoard: async (boardId) => {
      boards = boards.filter(({ id }) => id !== boardId);
      tasks = tasks.filter((task) => task.boardId !== boardId);
    },
    addMember: async (boardId, userId) => {
      const board = boards.find(({ id }) => id === boardId);
      if (board && !board.memberIds.includes(userId)) board.memberIds.push(userId);
    },

    listTasks: async (boardId) => tasks.filter((task) => task.boardId === boardId),
    createTask: async (boardId, input) => {
      const task: Task = { id: crypto.randomUUID(), boardId, status: "todo", version: 1, ...input };
      tasks = [...tasks, task];
      return task;
    },
    updateTask: async (boardId, taskId, version, input) => {
      const task = findTask(boardId, taskId);
      if (!task) return null;
      if (task.version !== version) return "conflict";
      return replace({ ...task, ...input, version: version + 1 });
    },
    moveTask: async (boardId, taskId, status) => {
      const task = findTask(boardId, taskId);
      return task ? replace({ ...task, status }) : null;
    },
    deleteTask: async (boardId, taskId) => {
      const exists = findTask(boardId, taskId) !== undefined;
      tasks = tasks.filter(({ id }) => id !== taskId || !exists);
      return exists;
    },
  };
}
```

## 4. One test for both

A false database in tests has a danger: it could behave **differently** from the real one. Then the tests are green, and the app is broken. The answer is a **contract test**: the same tests run against both versions.

```ts
// server/store/store.test.ts
// @vitest-environment node
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import type { TaskInput, User } from "../../shared/schemas.ts";
import { createMemoryStore } from "./memoryStore.ts";
import { createSqliteStore } from "./sqliteStore.ts";
import type { Store } from "./store.ts";

const input: TaskInput = { title: "Write tests", description: "", assigneeId: null, dueDate: null };

describe.each([
  { name: "SQLite", create: (): Store => createSqliteStore(":memory:") },
  { name: "memory", create: createMemoryStore },
])("store: $name", ({ create }) => {
  let store: Store;
  let anna: User;
  let ben: User;

  beforeEach(async () => {
    store = create();
    anna = (await store.createUser({ name: "Anna", email: "anna@x.com", passwordHash: "h1" }))!;
    ben = (await store.createUser({ name: "Ben", email: "ben@x.com", passwordHash: "h2" }))!;
  });

  it("accepts each email only once", async () => {
    expect(
      await store.createUser({ name: "X", email: "anna@x.com", passwordHash: "h" }),
    ).toBeNull();
    expect(await store.findUserByEmail("anna@x.com")).toEqual({ ...anna, passwordHash: "h1" });
    expect(await store.findUserByEmail("' OR 1=1 --")).toBeNull();
  });

  it("knows sessions until they end", async () => {
    const later = Date.now() + 1000;
    await store.createSession("hash", anna.id, later);

    expect(await store.findSessionUser("hash", later - 1)).toEqual(anna);
    expect(await store.findSessionUser("hash", later)).toBeNull();

    await store.deleteSession("hash");
    expect(await store.findSessionUser("hash", later - 1)).toBeNull();
  });

  it("shows a board only to its members", async () => {
    const { id } = await store.createBoard("Website", anna.id);
    expect(await store.findBoard(id, ben.id)).toBeNull();
    expect(await store.listBoards(ben.id)).toEqual([]);

    await store.addMember(id, ben.id);
    await store.addMember(id, ben.id); // twice is harmless
    expect((await store.findBoard(id, ben.id))?.members).toEqual([anna, ben]);
  });

  it("counts the open tasks", async () => {
    const { id } = await store.createBoard("Website", anna.id);
    const task = await store.createTask(id, input);
    await store.createTask(id, input);
    await store.moveTask(id, task.id, "done");

    expect((await store.listBoards(anna.id))[0].openTasks).toBe(1);
  });

  it("doesn't overwrite a newer version", async () => {
    const { id } = await store.createBoard("Website", anna.id);
    const task = await store.createTask(id, input);

    const changed = await store.updateTask(id, task.id, 1, { ...input, title: "New" });
    expect(changed).toMatchObject({ title: "New", version: 2, status: "todo" });
    expect(await store.updateTask(id, task.id, 1, input)).toBe("conflict");
    expect(await store.updateTask(id, "unknown", 1, input)).toBeNull();
  });

  it("never touches tasks of another board", async () => {
    const website = await store.createBoard("Website", anna.id);
    const secret = await store.createBoard("Secret", ben.id);
    const task = await store.createTask(secret.id, input);

    expect(await store.updateTask(website.id, task.id, 1, input)).toBeNull();
    expect(await store.moveTask(website.id, task.id, "done")).toBeNull();
    expect(await store.deleteTask(website.id, task.id)).toBe(false);
    expect(await store.listTasks(secret.id)).toEqual([task]);
  });

  it("deletes a board with its tasks", async () => {
    const { id } = await store.createBoard("Website", anna.id);
    await store.createTask(id, input);
    await store.deleteBoard(id);

    expect(await store.listTasks(id)).toEqual([]);
    expect(await store.listBoards(anna.id)).toEqual([]);
  });
});

it("SQLite keeps the data after a restart", async () => {
  const folder = mkdtempSync(join(tmpdir(), "teamboard-"));
  const file = join(folder, "test.db");
  const first = createSqliteStore(file);
  await first.createUser({ name: "Anna", email: "anna@x.com", passwordHash: "h" });
  first.close();

  const second = createSqliteStore(file); // runs the migrations again
  expect((await second.findUserByEmail("anna@x.com"))?.name).toBe("Anna");
  second.close();
  rmSync(folder, { recursive: true });
});
```

- **`:memory:`** is a real SQLite database that exists only in memory. Each test gets a fresh one, in less than a millisecond. For PostgreSQL, you would use Testcontainers, as in Java.
- **`// @vitest-environment node`**: these tests need no browser.
- **`describe.each`** runs the whole block twice.

```text
 ✓ store: SQLite > accepts each email only once
 ✓ store: SQLite > knows sessions until they end
 ✓ store: SQLite > shows a board only to its members
 ✓ store: SQLite > counts the open tasks
 ✓ store: SQLite > doesn't overwrite a newer version
 ✓ store: SQLite > never touches tasks of another board
 ✓ store: SQLite > deletes a board with its tasks
 ✓ store: memory > accepts each email only once
 ... (the same 7 tests)
 ✓ SQLite keeps the data after a restart

      Tests  15 passed (15)
```

## 5. Look into the database

If you have the program `sqlite3`, or the VS Code extension "SQLite Viewer", you can open the file `data/teamboard.db` later and see the tables. For a quick look, Node.js is enough:

```powershell
node -e "const { DatabaseSync } = require('node:sqlite'); console.table(new DatabaseSync('data/teamboard.db').prepare('SELECT name, email FROM users').all())"
```

## Common mistakes

| Mistake | Consequence |
| --- | --- |
| `` `SELECT ... WHERE email = '${email}'` `` | SQL injection |
| First read, then check, then write | Two requests at the same time get past the check |
| An `await` inside a transaction with one shared connection | Another request ends up in the same transaction |
| Changing an old migration | It has already run on the server, and nothing happens there |
| Only testing with the memory version | The SQL is never checked |

## Exercises

**Exercise 1.** Boards should have a color. Write the migration.

**Exercise 2.** Why does `updateTask` return `"conflict"` and not simply `null`?

**Exercise 3.** Write a contract test: the members of a board are sorted by name.

## Solutions

**Exercise 1.** A new entry at the end of the list. Boards that exist already need a value:

```sql
ALTER TABLE boards ADD COLUMN color TEXT NOT NULL DEFAULT 'blue';
```

**Exercise 2.** The user needs different messages: "Somebody else has changed it" and "It doesn't exist anymore". With `null` for both, the API couldn't know the difference.

**Exercise 3.**

```ts
it("sorts the members by name", async () => {
  const { id } = await store.createBoard("Website", ben.id);
  await store.addMember(id, anna.id);
  expect((await store.findBoard(id, ben.id))?.members.map(({ name }) => name)).toEqual([
    "Anna",
    "Ben",
  ]);
});
```
