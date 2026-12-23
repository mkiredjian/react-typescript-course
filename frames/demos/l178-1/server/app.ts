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
