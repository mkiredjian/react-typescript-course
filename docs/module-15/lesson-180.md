# Lesson 180: Project 5, testing and going online

Module 15, Project 5. The goal is to test the complete app in a real browser, and to publish it. This is the last lesson of the main course.

<video controls preload="none" poster="/videos/lesson-180-demo-1.jpg" src="/videos/lesson-180-demo-1.mp4"></video>

The video shows the finished app with its real server and database.

## 1. End-to-end tests

The tests so far have checked each part. What is still missing is the question: do the browser, the cookie, the server and the database really work **together**?

```ts
// playwright.config.ts
import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["html", { open: "never" }], ["list"]] : "list",
  use: { baseURL: `http://localhost:${PORT}`, trace: "on-first-retry" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: "npm run build && npm start",
    url: `http://localhost:${PORT}/api/health`,
    env: { PORT: String(PORT), DATABASE_FILE: ":memory:" },
  },
});
```

`npm run build && npm start` starts the app exactly as it runs later. `:memory:` gives each run an empty database.

```ts
// e2e/teamboard.spec.ts
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Browser, Page } from "@playwright/test";

async function register(page: Page, name: string) {
  const email = `${name.toLowerCase()}-${crypto.randomUUID()}@example.com`;
  await page.goto("/register");
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("a-long-password");
  await page.getByRole("button", { name: "Register" }).click();
  await expect(page.getByRole("heading", { name: "My boards" })).toBeVisible();
  return email;
}

async function createBoard(page: Page, name: string) {
  await page.getByLabel("New board").fill(name);
  await page.getByRole("button", { name: "Create" }).click();
  await expect(page.getByRole("heading", { name, level: 1 })).toBeVisible();
}

async function createTask(page: Page, title: string) {
  await page.getByRole("button", { name: "New task" }).click();
  await page.getByLabel("Title").fill(title);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
}

const openPerson = async (browser: Browser) => (await browser.newContext()).newPage();

test("from registration to a finished task", async ({ page }) => {
  await register(page, "Anna");
  await createBoard(page, "Garden");
  await createTask(page, "Buy seeds");

  await page.getByRole("button", { name: 'Move "Buy seeds" to Doing' }).click();
  await page.getByRole("button", { name: 'Move "Buy seeds" to Done' }).click();
  const done = page.getByRole("region", { name: "Done" });
  await expect(done.getByText("Buy seeds")).toBeVisible();
  await expect(done.getByRole("button", { name: "Buy seeds", exact: true })).toBeFocused();

  await page.waitForLoadState("networkidle");
  await page.reload();
  await expect(done.getByText("Buy seeds")).toBeVisible();
});

test("two people work together", async ({ page, browser }) => {
  const ben = await openPerson(browser);
  const benEmail = await register(ben, "Ben");
  await register(page, "Anna");
  await createBoard(page, "Party");
  await createTask(page, "Invite friends");

  // Ben is not a member yet
  await ben.goto(page.url());
  await expect(ben.getByRole("alert")).toContainText("not a member");

  await page.getByRole("button", { name: "Team (1)" }).click();
  await page.getByLabel("Invite by email").fill(benEmail);
  await page.getByRole("button", { name: "Invite", exact: true }).click();
  await expect(page.getByRole("dialog").getByText("Ben", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Close" }).click();

  await ben.reload();
  await ben.getByRole("button", { name: "Invite friends", exact: true }).click();
  await page.getByRole("button", { name: "Invite friends", exact: true }).click();
  await ben.getByLabel("Description").fill("Only 10 people");
  await ben.getByRole("button", { name: "Save" }).click();
  await expect(ben.getByRole("dialog")).toBeHidden();

  await page.getByLabel("Description").fill("Everybody!");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("alert")).toContainText("Somebody else has changed");
  await page.getByRole("button", { name: "Load the newest version" }).click();
  await expect(page.getByLabel("Description")).toHaveValue("Only 10 people");
});

test("the login protects everything", async ({ page, context }) => {
  await register(page, "Anna");
  await createBoard(page, "Private");
  const address = page.url();
  const [cookie] = await context.cookies();
  expect(cookie).toMatchObject({ httpOnly: true, sameSite: "Lax" });

  await page.getByRole("link", { name: "Log out" }).click();
  await expect(page.getByRole("heading", { name: "Log in" })).toBeVisible();

  // Even with the old cookie
  await context.addCookies([cookie]);
  await page.goto(address);
  await expect(page.getByRole("heading", { name: "Log in" })).toBeVisible();
});

test("a board can be deleted", async ({ page }) => {
  await register(page, "Anna");
  await createBoard(page, "Old");
  await page.getByRole("button", { name: "Delete board" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByText("You have no boards yet")).toBeVisible();
});

test("the server sends the right headers", async ({ request }) => {
  const start = await request.get("/boards/some-id");
  expect(start.headers()["content-type"]).toContain("text/html");
  expect(start.headers()["content-security-policy"]).toContain("default-src 'self'");
  expect((await request.get("/assets/missing.js")).status()).toBe(404);
  expect((await request.get("/api/missing")).status()).toBe(401);
});

test("no accessibility problems, and no errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error" && !message.text().includes("401")) errors.push(message.text());
  });

  await page.goto("/login");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await register(page, "Anna");
  await createBoard(page, "Garden");
  await createTask(page, "Buy seeds");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.getByRole("button", { name: "Buy seeds", exact: true }).click();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  expect(errors).toEqual([]);
});
```

- **`browser.newContext()`** is a second browser with its own cookies. So two people can work at the same time in one test.
- **Each test registers new people,** with a random email. So the tests don't disturb each other, although they all use one database.
- **The message 401 is expected:** before the login, `/me` answers with it, and the browser writes it into the console.

```text
  ✓  [desktop] › from registration to a finished task (1.6s)
  ✓  [desktop] › two people work together (1.9s)
  ✓  [desktop] › the login protects everything (751ms)
  ✓  [desktop] › a board can be deleted (737ms)
  ✓  [desktop] › the server sends the right headers (21ms)
  ✓  [desktop] › no accessibility problems, and no errors (1.6s)
  ... (the same 6 tests on the phone)

  12 passed (15.9s)
```

| Level | How many | Checks |
| --- | --- | --- |
| Store | 15 | SQL and memory do the same |
| API | 11 | Login, rights, rules |
| React with the real API code | 15 | What the user sees |
| End-to-end, on two screen sizes | 12 | Everything together, in a real browser |

## 2. One container

```dockerfile
# Dockerfile
FROM node:26-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:26-alpine
WORKDIR /app
ENV NODE_ENV=production COOKIE_SECURE=true PORT=3001 DATABASE_FILE=/data/teamboard.db
COPY package*.json ./
RUN npm ci --omit=dev && mkdir /data && chown node /data
COPY --from=build /app/dist ./dist
COPY server ./server
COPY shared ./shared
USER node
EXPOSE 3001
VOLUME /data
HEALTHCHECK CMD wget -qO- http://127.0.0.1:3001/api/health || exit 1
CMD ["node", "server/main.ts"]
```

```text
# .dockerignore
node_modules
dist
data
.git
.env*
```

- **The server isn't compiled.** Node.js runs the TypeScript files directly.
- **`--omit=dev`**: Vite, Vitest and the others don't get into the final image.
- **`USER node`**: the app doesn't run as administrator.
- **`node` directly in `CMD`, and not `npm start`**: so the signal `SIGTERM` reaches our code.
- **`/data` is a volume.** A container is thrown away with every update. The database must be **outside**.

```powershell
docker build -t teamboard .
docker run -p 3001:3001 -v teamboard-data:/data -e COOKIE_SECURE=false teamboard
```

`COOKIE_SECURE=false` is only for the try on your own computer without HTTPS.

## 3. Going online

**Netlify and Vercel don't fit here.** They run functions that start and disappear, without a disk of their own. Our app needs a process that keeps running, and a file that stays. These places fit:

| Place | What you do |
| --- | --- |
| Your own server (VPS) | Docker, and in front of it Caddy or Nginx for HTTPS |
| Fly.io, Railway, Render and similar services | Give them the `Dockerfile`, and add a **volume** for `/data` |
| Kubernetes | Possible, but only **one** pod, because of SQLite. With PostgreSQL, as many as you like |

On your own server, this is all that Caddy needs. It gets the certificate for HTTPS by itself:

```text
team.example.com {
  reverse_proxy localhost:3001
}
```

### The list before the start

- [ ] HTTPS works, and `COOKIE_SECURE` is `true`
- [ ] `/data` is a volume. **Test it:** create a board, restart the container, and look if it is still there
- [ ] A **backup** runs every night, and you have restored it once
- [ ] The pipeline (Lesson 173) runs all tests before each publication
- [ ] Errors are reported to you (Lesson 172)
- [ ] You know how to go back to the previous version

For the backup, don't simply copy the file while the app is running. SQLite has a command for it: `VACUUM INTO 'backup.db'`.

## 4. How to run everything

| Command | What happens |
| --- | --- |
| `npm run dev:api` and `npm run dev` | Development, at `http://localhost:5173` |
| `npm test` | Store, API and React |
| `npm run test:e2e` | Everything together |
| `npm run build`, then `npm start` | As in production, at `http://localhost:3001` |

## 5. Common bugs

| Problem | Cause and solution |
| --- | --- |
| The login works, but you are logged out at once | `COOKIE_SECURE=true` without HTTPS. The browser refuses the cookie |
| All data is gone after an update | No volume for `/data` |
| `database is locked` | Two processes use the same file. Only one container may run |
| 403 when deleting, only behind a proxy | The proxy removes the header `Sec-Fetch-Site`, or the browser is very old. Then `csrf()` compares `https://...` with the address that our server sees, `http://...`. Tell it your address: `csrf({ origin: "https://team.example.com" })` |
| Errors about `eval` in the console | `import "./zodConfig"` is missing in `main.tsx`, or it isn't the first import |
| `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX` | An `enum` or a similar form in `server` or `shared` |
| `ERR_MODULE_NOT_FOUND` only in the container | A package is under `devDependencies`, but the server needs it |

## 6. Ideas for more

**Small:** change the name of a board, remove members, leave a board, colors, search.

**Medium:** comments on tasks, a history ("Anna moved this on Tuesday"), password reset by email, drag and drop.

**Large:**

- **Changes in real time** with Server-Sent Events. The server sends "board X has changed", and the client calls `invalidateQueries`. This is one new route, and about 20 lines in React.
- **PostgreSQL**: write `postgresStore.ts`, and add it to the contract test. When it is green, change one line in `main.ts`.
- **Spring Boot instead of Hono**: the table with the API in Lesson 175 is the plan. The React part and the end-to-end tests stay the same. For you as a Java developer, this is the best exercise of all: the 12 end-to-end tests tell you when your version is finished. Compare it with [Module 16](/module-16/lesson-181).

## 7. The end of Module 15

**Key takeaways**

1. One interface between the API and the database makes tests, the demo and a later change possible.
2. Shared schemas keep both sides together. The server still checks everything.
3. The safest check is the one that you can't forget: `findBoard` needs the user.
4. Optimistic updates make an app feel fast. They need a way back.
5. A project is finished when somebody else can start, test and publish it.

**Terminology**

| Word | Meaning |
| --- | --- |
| Migration | A step that changes the structure of a database |
| Middleware | A function that runs before the route |
| Salt | A random value, so that equal passwords have different hashes |
| Contract test | The same tests for several versions of one interface |
| Volume | A folder that survives the container |
| Optimistic update | The screen changes before the server has answered |

## Knowledge assessment

Answer without looking, and then open the solutions.

1. Why does the API say 404 instead of 403 for the board of a stranger?
2. Why is the session token saved as a hash, and why is SHA-256 enough here, but not for passwords?
3. What happens if two people save the same task at the same moment?
4. Why must a schema be checked on the server, although the form already uses it?
5. Why does the memory storage need the same tests as SQLite?
6. A colleague wants to run three containers for more speed. What do you say?
7. A card jumps back for a moment after moving. Where do you look first?
8. Which part of the state is in the address, and why?

::: details Solutions

1. 403 would tell that the board exists.
2. A stolen database must not contain usable tokens. A token has 32 random bytes and can't be tried out. Passwords are short and can be guessed, so they need a slow calculation.
3. `UPDATE ... WHERE version = ?` works for the first one. For the second one, no row fits, and the answer is 409.
4. Everybody can send requests without our form.
5. If it behaved differently, the tests of the API and of React would prove something wrong.
6. With SQLite, this isn't possible. First measure if speed is a problem at all. If yes: PostgreSQL.
7. In `onMutate`: is `cancelQueries` there? Then in `onSettled`: is the list loaded again too early?
8. The filter "Only my tasks". It survives a reload, and can be shared as a link.

:::

## You have finished the course

180 lessons, 15 modules and 5 projects. You started with `npm create vite`, and now you have built an app with a frontend, an API, a database, a login and tests.

**What you can do now:**

- Build React components with precise types, and explain why they render
- Choose the right place for each state
- Load data, change it, and handle all errors
- Write forms, tests and accessible interfaces
- Protect, measure and publish an app

**How to continue:**

1. **Build something of your own.** Small, but finished and online. You learn more from it than from any other course.
2. **Read foreign code.** Take an open-source React project, and follow one click from the button to the server.
3. **Then widen your view:** a framework with server rendering (Next.js or React Router in framework mode, Lesson 170), React Native for apps on phones, or your own component library with Storybook.
4. **Come back.** Versions change, but the ideas stay: clear borders, one place for each state, types that make mistakes impossible, and tests that check what the user sees.

**For Java developers,** there is an extra: [Module 16](/module-16/lesson-181) replaces the server of this project with Spring Boot.

Thank you for staying until the end. Now go and build something.
