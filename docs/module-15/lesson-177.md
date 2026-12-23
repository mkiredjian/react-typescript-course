# Lesson 177: Project 5, the REST API with login

Module 15, Project 5. The goal is a safe API: passwords, sessions, rights, and clear errors.

## 1. Errors and input in one place

```ts
// server/http.ts
import type { Context } from "hono";
import type { z } from "zod";

/** An expected error. It becomes an answer for the browser. */
export class Problem extends Error {
  readonly status: 401 | 403 | 404 | 409 | 415 | 422 | 429;
  readonly fieldErrors: Record<string, string>;

  constructor(status: Problem["status"], message: string, fieldErrors = {}) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

/** Reads the body as JSON and checks it with a schema. */
export async function readBody<T>(c: Context, schema: z.ZodType<T>): Promise<T> {
  if (!c.req.header("Content-Type")?.includes("application/json")) {
    throw new Problem(415, "Please send JSON");
  }
  const body: unknown = await c.req.json().catch(() => null);
  const result = schema.safeParse(body);
  if (result.success) return result.data;

  const errors: Record<string, string> = {};
  for (const { path, message } of result.error.issues) errors[String(path[0] ?? "")] ??= message;
  throw new Problem(422, "Please check your input", errors);
}
```

`Problem` works like an exception with `@ResponseStatus` in Spring, and `readBody` like `@Valid @RequestBody`.

**Why do we insist on JSON?** An HTML form on a foreign page can send a `POST`, but not with the type `application/json`. This is one more protection against CSRF.

## 2. Passwords

We never save a password. We save a **hash**: a value that is calculated from it, but can't be calculated back.

```ts
// server/auth/types.ts
export type Passwords = {
  hash: (password: string) => Promise<string>;
  verify: (password: string, saved: string) => Promise<boolean>;
};
```

```ts
// server/auth/passwords.ts
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import type { Passwords } from "./types.ts";

const calculate = promisify<string, Buffer, number, object, Buffer>(scrypt);
const COST = { N: 2 ** 17, r: 8, p: 1, maxmem: 256 * 1024 * 1024 };
const LENGTH = 32;

export const scryptPasswords: Passwords = {
  hash: async (password) => {
    const salt = randomBytes(16);
    const hash = await calculate(password, salt, LENGTH, COST);
    return `scrypt:${salt.toString("base64")}:${hash.toString("base64")}`;
  },
  verify: async (password, saved) => {
    const [, salt, hash] = saved.split(":");
    const expected = Buffer.from(hash, "base64");
    const actual = await calculate(password, Buffer.from(salt, "base64"), LENGTH, COST);
    return timingSafeEqual(actual, expected);
  },
};
```

- **scrypt is slow on purpose.** One login takes a few tenths of a second, and nobody notices it. But somebody who has stolen the database can only try a few passwords per second, instead of billions. In Spring, `BCryptPasswordEncoder` does the same job.
- **The salt** is random for each user. So two people with the same password have different hashes.
- **`timingSafeEqual`** always takes the same time. A normal `===` stops at the first difference, and this tiny difference in time could tell something.

The type `Passwords` has a file of its own, because `passwords.ts` needs Node.js. In the next lesson, a part of the API also runs in the browser, and there only the type is needed.

Never use `sha256(password)`. It is made to be **fast**, and that is exactly wrong here.

## 3. Sessions

```ts
// server/auth/sessions.ts
import type { Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import type { User } from "../../shared/schemas.ts";
import type { Store } from "../store/store.ts";

export const SESSION_SECONDS = 7 * 24 * 60 * 60;

/** Where the browser keeps the token. The tests use their own version. */
export type SessionCookie = {
  read: (c: Context) => string | undefined;
  write: (c: Context, token: string) => void;
  clear: (c: Context) => void;
};

export function createHttpCookie(secure: boolean): SessionCookie {
  const name = secure ? "__Host-session" : "session";
  const options = { path: "/", httpOnly: true, sameSite: "Lax", secure } as const;
  return {
    read: (c) => getCookie(c, name),
    write: (c, token) => setCookie(c, name, token, { ...options, maxAge: SESSION_SECONDS }),
    clear: (c) => void deleteCookie(c, name, options),
  };
}

const toHex = (bytes: Uint8Array) =>
  Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");

async function hashToken(token: string): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return toHex(new Uint8Array(hash));
}

export function createSessions(store: Store, cookie: SessionCookie) {
  return {
    start: async (c: Context, user: User) => {
      const token = toHex(crypto.getRandomValues(new Uint8Array(32)));
      await store.createSession(
        await hashToken(token),
        user.id,
        Date.now() + SESSION_SECONDS * 1000,
      );
      cookie.write(c, token);
    },
    findUser: async (c: Context): Promise<User | null> => {
      const token = cookie.read(c);
      return token ? store.findSessionUser(await hashToken(token), Date.now()) : null;
    },
    end: async (c: Context) => {
      const token = cookie.read(c);
      if (token) await store.deleteSession(await hashToken(token));
      cookie.clear(c);
    },
  };
}
export type Sessions = ReturnType<typeof createSessions>;
```

1. **The token is 32 random bytes.** Nobody can guess it.
2. **The database contains only its hash.** If somebody steals the database, they can't log in with it. SHA-256 is right here: a random token of this length can't be tried out, unlike a password.
3. **`logout` deletes the session on the server.** A stolen cookie is worthless afterwards. With a JWT alone, this wouldn't be possible.
4. **`__Host-`** is only used with HTTPS (Lesson 148).

## 4. A limit for attempts

```ts
// server/auth/limiter.ts
/** Remembers failures. After too many, the key is blocked for a while. */
export function createLimiter(max = 5, windowMs = 15 * 60_000, now = () => Date.now()) {
  const failures = new Map<string, number[]>();
  const recent = (key: string) =>
    (failures.get(key) ?? []).filter((time) => time > now() - windowMs);

  return {
    isBlocked: (key: string) => recent(key).length >= max,
    addFailure: (key: string) => {
      failures.set(key, [...recent(key), now()]);
      if (failures.size > 10_000) failures.delete(failures.keys().next().value!);
    },
    clear: (key: string) => void failures.delete(key),
  };
}
```

After 5 wrong passwords for an email, this account is blocked for 15 minutes. The disadvantage: somebody can block Anna on purpose. Larger systems also count by IP address, and show a CAPTCHA. The line with `10_000` prevents the memory from growing forever.

## 5. The routes

```ts
// server/routes/auth.ts
import { Hono } from "hono";
import { loginSchema, registerSchema } from "../../shared/schemas.ts";
import { createLimiter } from "../auth/limiter.ts";
import type { Sessions } from "../auth/sessions.ts";
import type { Passwords } from "../auth/types.ts";
import { Problem, readBody } from "../http.ts";
import type { Store } from "../store/store.ts";

type Dependencies = { store: Store; passwords: Passwords; sessions: Sessions };

export function createAuthRoutes({ store, passwords, sessions }: Dependencies) {
  const limiter = createLimiter();
  // Is compared if the email doesn't exist, so that both cases take the same time
  const unusedHash = passwords.hash("nobody has this password");

  return new Hono()
    .post("/register", async (c) => {
      const { name, email, password } = await readBody(c, registerSchema);
      const user = await store.createUser({
        name,
        email,
        passwordHash: await passwords.hash(password),
      });
      if (!user) {
        throw new Problem(422, "Please check your input", {
          email: "There is already an account with this email",
        });
      }
      await sessions.start(c, user);
      return c.json(user, 201);
    })
    .post("/login", async (c) => {
      const { email, password } = await readBody(c, loginSchema);
      if (limiter.isBlocked(email)) {
        throw new Problem(429, "Too many attempts. Please try again in 15 minutes.");
      }
      const found = await store.findUserByEmail(email);
      const isCorrect = await passwords.verify(password, found?.passwordHash ?? (await unusedHash));
      if (!found || !isCorrect) {
        limiter.addFailure(email);
        throw new Problem(401, "The email or the password is wrong");
      }
      limiter.clear(email);
      const user = { id: found.id, name: found.name, email: found.email };
      await sessions.start(c, user);
      return c.json(user);
    })
    .post("/logout", async (c) => {
      await sessions.end(c);
      return c.body(null, 204);
    })
    .get("/me", async (c) => {
      const user = await sessions.findUser(c);
      if (!user) throw new Problem(401, "Please log in");
      return c.json(user);
    });
}
```

**`unusedHash`** is a small but important detail. Without it, an unknown email would be answered in 1 ms, and a known one in 300 ms. An attacker could measure who has an account, although the message is the same.

The answer contains `{ id, name, email }`, and not `found`. Otherwise, the hash of the password would be sent to the browser.

```ts
// server/routes/boards.ts
import { Hono } from "hono";
import {
  boardInputSchema,
  memberInputSchema,
  statusInputSchema,
  taskChangeSchema,
  taskInputSchema,
} from "../../shared/schemas.ts";
import type { Board, User } from "../../shared/schemas.ts";
import { Problem, readBody } from "../http.ts";
import type { Store } from "../store/store.ts";

export type UserEnv = { Variables: { user: User } };
type BoardEnv = { Variables: { user: User; board: Board } };

function checkAssignee(board: Board, assigneeId: string | null) {
  if (assigneeId && !board.members.some(({ id }) => id === assigneeId)) {
    throw new Problem(422, "Please check your input", {
      assigneeId: "This person is not a member of the board",
    });
  }
}

/** Everything below /boards/:boardId. Only members get this far. */
function createBoardRoutes(store: Store) {
  const routes = new Hono<BoardEnv>();

  routes.use(async (c, next) => {
    const board = await store.findBoard(c.req.param("boardId") ?? "", c.get("user").id);
    if (!board) throw new Problem(404, "This board doesn't exist");
    c.set("board", board);
    await next();
  });

  function requireOwner(board: Board, user: User) {
    if (board.ownerId !== user.id) throw new Problem(403, "Only the owner may do this");
  }

  return routes
    .get("/", (c) => c.json(c.get("board")))
    .delete("/", async (c) => {
      requireOwner(c.get("board"), c.get("user"));
      await store.deleteBoard(c.get("board").id);
      return c.body(null, 204);
    })
    .post("/members", async (c) => {
      const board = c.get("board");
      requireOwner(board, c.get("user"));
      const { email } = await readBody(c, memberInputSchema);
      const found = await store.findUserByEmail(email);
      if (!found) {
        throw new Problem(422, "Please check your input", {
          email: "There is no account with this email",
        });
      }
      await store.addMember(board.id, found.id);
      return c.json(await store.findBoard(board.id, board.ownerId), 201);
    })
    .get("/tasks", async (c) => c.json(await store.listTasks(c.get("board").id)))
    .post("/tasks", async (c) => {
      const input = await readBody(c, taskInputSchema);
      checkAssignee(c.get("board"), input.assigneeId);
      return c.json(await store.createTask(c.get("board").id, input), 201);
    })
    .put("/tasks/:taskId", async (c) => {
      const { version, ...input } = await readBody(c, taskChangeSchema);
      checkAssignee(c.get("board"), input.assigneeId);
      const result = await store.updateTask(
        c.get("board").id,
        c.req.param("taskId"),
        version,
        input,
      );
      if (result === "conflict") {
        throw new Problem(409, "Somebody else has changed this task in the meantime");
      }
      if (!result) throw new Problem(404, "This task doesn't exist anymore");
      return c.json(result);
    })
    .put("/tasks/:taskId/status", async (c) => {
      const { status } = await readBody(c, statusInputSchema);
      const task = await store.moveTask(c.get("board").id, c.req.param("taskId"), status);
      if (!task) throw new Problem(404, "This task doesn't exist anymore");
      return c.json(task);
    })
    .delete("/tasks/:taskId", async (c) => {
      await store.deleteTask(c.get("board").id, c.req.param("taskId"));
      return c.body(null, 204);
    });
}

export function createBoardsRoutes(store: Store) {
  return new Hono<UserEnv>()
    .get("/", async (c) => c.json(await store.listBoards(c.get("user").id)))
    .post("/", async (c) => {
      const { name } = await readBody(c, boardInputSchema);
      return c.json(await store.createBoard(name, c.get("user").id), 201);
    })
    .route("/:boardId", createBoardRoutes(store));
}
```

- **A middleware** is a function that runs before the route. In Spring, it is a filter or an interceptor. The one here loads the board and checks the membership. All routes below get `c.get("board")`, and none of them can forget the check.
- **404 instead of 403** for foreign boards. "Forbidden" would tell a stranger that this board exists.
- **`checkAssignee`**: the browser shows only members in the list. But a request can contain any id (Lesson 146).
- **Deleting a task twice** answers 204 both times. The wish "it should be gone" is fulfilled.

## 6. Put together

```ts
// server/app.ts
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { csrf } from "hono/csrf";
import { HTTPException } from "hono/http-exception";
import { createSessions } from "./auth/sessions.ts";
import type { SessionCookie } from "./auth/sessions.ts";
import type { Passwords } from "./auth/types.ts";
import { Problem } from "./http.ts";
import { createAuthRoutes } from "./routes/auth.ts";
import { createBoardsRoutes } from "./routes/boards.ts";
import type { UserEnv } from "./routes/boards.ts";
import type { Store } from "./store/store.ts";

type Dependencies = { store: Store; passwords: Passwords; cookie: SessionCookie };

/** Knows no database and no port. So it runs everywhere. */
export function createApp({ store, passwords, cookie }: Dependencies) {
  const sessions = createSessions(store, cookie);
  const app = new Hono<UserEnv>().basePath("/api");

  app.use(csrf());
  app.use(bodyLimit({ maxSize: 100 * 1024 }));
  app.use(async (c, next) => {
    await next();
    c.header("Cache-Control", "no-store");
  });

  app.get("/health", (c) => c.json({ status: "ok" }));
  app.route("/auth", createAuthRoutes({ store, passwords, sessions }));

  // From here on, everybody must be logged in
  app.use(async (c, next) => {
    const user = await sessions.findUser(c);
    if (!user) throw new Problem(401, "Please log in");
    c.set("user", user);
    await next();
  });
  app.route("/boards", createBoardsRoutes(store));

  app.notFound((c) => c.json({ message: "This address doesn't exist", errors: {} }, 404));
  app.onError((error, c) => {
    if (error instanceof Problem) {
      return c.json({ message: error.message, errors: error.fieldErrors }, error.status);
    }
    if (error instanceof HTTPException) {
      return c.json({ message: "This request is not allowed", errors: {} }, error.status);
    }
    console.error(error); // for us
    return c.json({ message: "The server has a problem", errors: {} }, 500); // for the user
  });

  return app;
}
```

**The order is the protection.** Everything above "From here on" is public, and everything below needs a login. A new route at the end is protected automatically.

**`createApp` receives everything from outside:** the storage, the passwords, the cookie. This is dependency injection without a framework. The reward comes immediately: the tests need no server, no port and no file.

**`no-store`**: private data must not stay in the memory of the browser or of a proxy.

## 7. Settings and start

```ts
// server/config.ts
import { z } from "zod";

const configSchema = z.object({
  PORT: z.coerce.number().int().default(3001),
  DATABASE_FILE: z.string().default("data/teamboard.db"),
  COOKIE_SECURE: z.stringbool().default(false),
});

export function readConfig(env: Record<string, string | undefined>) {
  const config = configSchema.parse(env);
  if (env.NODE_ENV === "production" && !config.COOKIE_SECURE) {
    console.warn("Warning: COOKIE_SECURE is not set. Use this only on your own computer.");
  }
  return config;
}
```

```ts
// server/main.ts
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { secureHeaders } from "hono/secure-headers";
import { createApp } from "./app.ts";
import { scryptPasswords } from "./auth/passwords.ts";
import { createHttpCookie } from "./auth/sessions.ts";
import { readConfig } from "./config.ts";
import { createSqliteStore } from "./store/sqliteStore.ts";

const config = readConfig(process.env);
mkdirSync(dirname(config.DATABASE_FILE), { recursive: true });
const store = createSqliteStore(config.DATABASE_FILE);

const app = new Hono();
app.use(
  secureHeaders({
    contentSecurityPolicy: {
      defaultSrc: ["'self'"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      frameAncestors: ["'none'"],
    },
  }),
);
app.route(
  "/",
  createApp({
    store,
    passwords: scryptPasswords,
    cookie: createHttpCookie(config.COOKIE_SECURE),
  }),
);

// The built frontend (Lesson 171)
app.use(
  "/assets/*",
  serveStatic({
    root: "./dist",
    onFound: (_path, c) => c.header("Cache-Control", "public, max-age=31536000, immutable"),
  }),
);
app.get("/assets/*", (c) => c.notFound());
app.use(serveStatic({ root: "./dist" }));
app.get("*", serveStatic({ path: "./dist/index.html" }));

const server = serve({ fetch: app.fetch, port: config.PORT }, ({ port }) =>
  console.log(`Teamboard: http://localhost:${port}`),
);

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    server.close(() => {
      store.close();
      process.exit(0);
    });
  });
}
```

- **One process for everything:** the API, and the built frontend. The rules for the files are the same as for Nginx in Lesson 171.
- **`SIGTERM`**: Docker sends this signal before it stops a container. We finish the running requests, and close the database properly.
- **The Content Security Policy** works here without exceptions, because our app has no code in the HTML.

## 8. Tests for the API

`app.request` sends a request directly to the app, without a network:

```ts
// server/app.test.ts
// @vitest-environment node
import { describe, expect, it } from "vitest";
import { createApp } from "./app.ts";
import { createLimiter } from "./auth/limiter.ts";
import { scryptPasswords } from "./auth/passwords.ts";
import { createHttpCookie } from "./auth/sessions.ts";
import type { Passwords } from "./auth/types.ts";
import { createSqliteStore } from "./store/sqliteStore.ts";

// Fast, only for tests
const passwords: Passwords = {
  hash: async (password) => `test:${password}`,
  verify: async (password, saved) => saved === `test:${password}`,
};
const task = { title: "Test", description: "", assigneeId: null, dueDate: null };

function setup() {
  const app = createApp({
    store: createSqliteStore(":memory:"),
    passwords,
    cookie: createHttpCookie(true),
  });

  /** A browser of its own, with its own cookie. */
  function openBrowser() {
    let cookie = "";
    return async (method: string, path: string, body?: unknown) => {
      const response = await app.request(`/api${path}`, {
        method,
        headers: { Cookie: cookie, "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const setCookie = response.headers.get("Set-Cookie");
      if (setCookie) cookie = setCookie.split(";")[0];
      const text = await response.text();
      return { status: response.status, body: text ? JSON.parse(text) : null, setCookie };
    };
  }

  async function register(name: string) {
    const send = openBrowser();
    const email = `${name.toLowerCase()}@x.com`;
    const { body } = await send("POST", "/auth/register", {
      name,
      email,
      password: "long-password",
    });
    return { send, user: body };
  }
  return { app, openBrowser, register };
}

describe("login", () => {
  it("creates a safe cookie, and never sends the password back", async () => {
    const send = setup().openBrowser();
    const input = { name: "Anna", email: " Anna@X.com ", password: "long-password" };
    const { status, body, setCookie } = await send("POST", "/auth/register", input);

    expect(status).toBe(201);
    expect(body).toEqual({ id: expect.any(String), name: "Anna", email: "anna@x.com" });
    for (const word of ["__Host-session=", "HttpOnly", "Secure", "SameSite=Lax"]) {
      expect(setCookie).toContain(word);
    }
    expect((await send("GET", "/auth/me")).body.name).toBe("Anna");
  });

  it("answers the same for a wrong email and a wrong password", async () => {
    const { openBrowser, register } = setup();
    await register("Anna");
    const send = openBrowser();
    const wrong = await send("POST", "/auth/login", { email: "anna@x.com", password: "x" });
    const unknown = await send("POST", "/auth/login", { email: "nobody@x.com", password: "x" });

    expect(wrong.status).toBe(401);
    expect(unknown).toEqual(wrong);
  });

  it("blocks after 5 wrong attempts", async () => {
    const { openBrowser, register } = setup();
    await register("Anna");
    const send = openBrowser();
    const login = { email: "anna@x.com", password: "x" };
    for (let i = 0; i < 5; i++) expect((await send("POST", "/auth/login", login)).status).toBe(401);

    const correct = { ...login, password: "long-password" };
    expect((await send("POST", "/auth/login", correct)).status).toBe(429);
  });

  it("ends the session on the server", async () => {
    const { app, register } = setup();
    const { send } = await register("Anna");
    const { setCookie } = await send("POST", "/auth/login", {
      email: "anna@x.com",
      password: "long-password",
    });
    const stolen = { headers: { Cookie: setCookie!.split(";")[0] } };
    expect((await app.request("/api/auth/me", stolen)).status).toBe(200);

    await send("POST", "/auth/logout");
    expect((await app.request("/api/auth/me", stolen)).status).toBe(401);
  });
});

describe("rights", () => {
  it("hides foreign boards completely", async () => {
    const { openBrowser, register } = setup();
    const anna = await register("Anna");
    const ben = await register("Ben");
    const { body: board } = await anna.send("POST", "/boards", { name: "Secret" });
    const path = `/boards/${board.id}`;

    for (const [method, address, body] of [
      ["GET", path],
      ["DELETE", path],
      ["GET", `${path}/tasks`],
      ["POST", `${path}/tasks`, task],
      ["POST", `${path}/members`, { email: "ben@x.com" }],
    ] as const) {
      expect((await ben.send(method, address, body)).status).toBe(404);
      expect((await openBrowser()(method, address, body)).status).toBe(401);
    }
  });

  it("lets members work, but only the owner delete", async () => {
    const { register } = setup();
    const anna = await register("Anna");
    const ben = await register("Ben");
    const { body: board } = await anna.send("POST", "/boards", { name: "Website" });
    await anna.send("POST", `/boards/${board.id}/members`, { email: "ben@x.com" });

    expect((await ben.send("POST", `/boards/${board.id}/tasks`, task)).status).toBe(201);
    expect((await ben.send("DELETE", `/boards/${board.id}`)).status).toBe(403);
    expect((await anna.send("DELETE", `/boards/${board.id}`)).status).toBe(204);
  });
});

describe("tasks", () => {
  it("checks the input, and the person", async () => {
    const { register } = setup();
    const anna = await register("Anna");
    const ben = await register("Ben");
    const { body: board } = await anna.send("POST", "/boards", { name: "Website" });
    const path = `/boards/${board.id}/tasks`;

    const empty = await anna.send("POST", path, { ...task, title: " ", dueDate: "tomorrow" });
    expect(empty.status).toBe(422);
    expect(Object.keys(empty.body.errors)).toEqual(["title", "dueDate"]);

    const stranger = await anna.send("POST", path, { ...task, assigneeId: ben.user.id });
    expect(stranger.body.errors.assigneeId).toContain("not a member");
  });

  it("protects against overwriting, but moving always works", async () => {
    const { send } = await setup().register("Anna");
    const { body: board } = await send("POST", "/boards", { name: "Website" });
    const { body: created } = await send("POST", `/boards/${board.id}/tasks`, task);
    const path = `/boards/${board.id}/tasks/${created.id}`;

    expect((await send("PUT", path, { ...task, version: 1 })).body.version).toBe(2);
    expect((await send("PUT", path, { ...task, version: 1 })).status).toBe(409);
    expect((await send("PUT", `${path}/status`, { status: "done" })).body.status).toBe("done");
  });
});

it("refuses forms from other websites", async () => {
  const { app } = setup();
  const response = await app.request("/api/auth/logout", {
    method: "POST",
    headers: {
      Origin: "https://evil.example",
      "Content-Type": "application/x-www-form-urlencoded",
    },
  });
  expect(response.status).toBe(403);
});

it("hashes passwords with a random salt", async () => {
  const [first, second] = await Promise.all([
    scryptPasswords.hash("secret"),
    scryptPasswords.hash("secret"),
  ]);
  expect(first).not.toBe(second);
  expect(await scryptPasswords.verify("secret", first)).toBe(true);
  expect(await scryptPasswords.verify("Secret", first)).toBe(false);
});

it("forgets old failures", () => {
  let time = 0;
  const limiter = createLimiter(2, 1000, () => time);
  limiter.addFailure("a");
  limiter.addFailure("a");
  expect(limiter.isBlocked("a")).toBe(true);
  expect(limiter.isBlocked("b")).toBe(false);

  time = 1001;
  expect(limiter.isBlocked("a")).toBe(false);
});
```

```text
 ✓ login > creates a safe cookie, and never sends the password back
 ✓ login > answers the same for a wrong email and a wrong password
 ✓ login > blocks after 5 wrong attempts
 ✓ login > ends the session on the server
 ✓ rights > hides foreign boards completely
 ✓ rights > lets members work, but only the owner delete
 ✓ tasks > checks the input, and the person
 ✓ tasks > protects against overwriting, but moving always works
 ✓ refuses forms from other websites
 ✓ hashes passwords with a random salt
 ✓ forgets old failures

      Tests  11 passed (11)
```

Look at the test "hides foreign boards completely". It is the most valuable one of the project. It tries **every** route with a stranger, and without a login. If somebody adds a route and forgets the protection, add a line here, and you know it.

## 9. Try it by hand

```powershell
npm run dev:api
```

```powershell
$body = '{"name":"Anna","email":"anna@example.com","password":"long-password"}'
Invoke-RestMethod http://localhost:3001/api/auth/register -Method Post -Body $body -ContentType application/json -SessionVariable me
Invoke-RestMethod http://localhost:3001/api/boards -Method Post -Body '{"name":"Website"}' -ContentType application/json -WebSession $me
Invoke-RestMethod http://localhost:3001/api/boards -WebSession $me
```

`-SessionVariable` keeps the cookie, like a browser.

## Common mistakes

| Mistake | Consequence |
| --- | --- |
| `c.json(found)` with the user from the database | The password hash goes to the browser |
| The check of the login stands below the routes | They are public |
| `catch (e) { return c.json({ message: e.message }) }` | Internal details for everybody |
| Rights are checked in each route by hand | One of them will be forgotten |
| `sha256` for passwords | Can be tried out in minutes |

## Exercises

**Exercise 1.** A member wants to leave a board. Design the route: method, address, who may do it, and what happens with the owner?

**Exercise 2.** Why does `login` start a **new** session each time, and never use an old one again?

**Exercise 3.** How would you build "Log out on all devices"?

## Solutions

**Exercise 1.** `DELETE /api/boards/:boardId/members/me`. Every member may do it, except the owner: 409 "First give the board to somebody else, or delete it". The tasks of this person should be set to "nobody".

**Exercise 2.** It prevents session fixation: an attacker who knows the old token would be logged in too.

**Exercise 3.** `DELETE FROM sessions WHERE user_id = ?`. This is easy, because the sessions are in the database. Also do it when somebody changes their password.
