import type { Context } from "hono";
import { createApp } from "../../server/app";
import type { SessionCookie } from "../../server/auth/sessions";
import { createMemoryStore } from "../../server/store/memoryStore";

/** Not safe at all! Only for tests and the demo. */
const fakePasswords = {
  hash: async (password: string) => `fake:${password}`,
  verify: async (password: string, saved: string) => saved === `fake:${password}`,
};

function createMemoryCookie(): SessionCookie {
  let token: string | undefined;
  return {
    read: () => token,
    write: (_c: Context, newToken: string) => {
      token = newToken;
    },
    clear: () => {
      token = undefined;
    },
  };
}

export async function createMemoryApi(today = new Date()) {
  const store = createMemoryStore();
  const inDays = (days: number) =>
    new Date(today.getTime() + days * 86_400_000).toISOString().slice(0, 10);

  const passwordHash = await fakePasswords.hash("demo-password");
  const anna = (await store.createUser({
    name: "Anna",
    email: "anna@example.com",
    passwordHash,
  }))!;
  const ben = (await store.createUser({ name: "Ben", email: "ben@example.com", passwordHash }))!;

  const website = await store.createBoard("Website", anna.id);
  await store.addMember(website.id, ben.id);
  const add = (title: string, assigneeId: string | null, dueDate: string | null) =>
    store.createTask(website.id, { title, description: "", assigneeId, dueDate });
  await add("Write the texts", anna.id, inDays(3));
  await add("Choose the photos", null, null);
  const logo = await add("Draw the logo", ben.id, inDays(-2));
  const domain = await add("Buy the domain", anna.id, null);
  await store.moveTask(website.id, logo.id, "doing");
  await store.moveTask(website.id, domain.id, "done");

  /** Each call is a browser of its own, all with the same data. */
  function openBrowser() {
    const app = createApp({ store, passwords: fakePasswords, cookie: createMemoryCookie() });
    return async (path: string, init?: RequestInit) => {
      const headers = new Headers(init?.headers);
      // A real browser adds the header "Origin", and csrf() checks it. JSON is allowed without it.
      if (!headers.has("Content-Type")) headers.set("Content-Type", "application/json");
      return app.fetch(new Request(new URL(path, "http://localhost"), { ...init, headers }));
    };
  }
  return { store, openBrowser, anna, ben, boardId: website.id };
}
