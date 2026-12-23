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
