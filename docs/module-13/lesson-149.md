# Lesson 149: Secrets, environment variables and the build

Module 13, Chapter 1. The goal is to know what everybody can read, and where a secret really belongs.

## A small experiment

Create a file `.env` in a Vite project:

```text
VITE_API_URL=https://api.example.com
VITE_MAIL_KEY=sk-secret-12345
DB_PASSWORD=very-secret
```

And use all of them:

```ts
document.title = import.meta.env.VITE_MAIL_KEY + import.meta.env.DB_PASSWORD;
```

After `npm run build`, this is what I found in the finished JavaScript file in `dist/assets`:

```text
document.title=`sk-secret-12345undefined`
```

- `VITE_MAIL_KEY` is there **in plain text**. Every visitor can read it.
- `DB_PASSWORD` is `undefined`. Vite passes on only names with `VITE_`, so that you don't publish something by mistake.

So `VITE_` doesn't mean "this belongs to Vite". It means "**please publish this**".

## What may be public?

| Value | In the frontend? |
| --- | --- |
| Address of the API | Yes |
| Public key of Stripe (`pk_...`), Google Maps key | Yes, they are made for it. **Limit them** to your domain in the settings of the provider |
| Id of Google Analytics or Sentry | Yes |
| Secret key of Stripe (`sk_...`) | **Never** |
| Key for an AI or mail service | **Never.** Others use it, and you pay |
| Password of the database | **Never** |

The question is not "Is it called *key*?", but "**What could a stranger do with it?**"

## The solution: a server in between

If your app needs a service with a secret key, it asks **your** server, and your server asks the service:

```text
Browser ──POST /api/summary──► Your server ──with the secret key──► AI service
          (login cookie)        │
                                ├─ Is the user logged in?
                                ├─ Not more than 20 requests per day?
                                └─ Is the text short enough?
```

Without the three questions, your server would be an open door: nobody knows your key, but everybody can use it.

If you have no backend, a **serverless function** is enough, for example on Netlify:

```ts
// netlify/functions/weather.ts
export default async (request: Request) => {
  const city = new URL(request.url).searchParams.get("city") ?? "";
  if (city.length < 2 || city.length > 60) {
    return Response.json({ message: "Please enter a city" }, { status: 400 });
  }

  const url = new URL("https://weather.example.com/v1/current");
  url.searchParams.set("q", city);
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${process.env.WEATHER_KEY}` },
  });
  if (!response.ok) {
    return Response.json({ message: "The weather is not available" }, { status: 502 });
  }

  const { temperature } = await response.json();
  return Response.json({ temperature });
};

export const config = { path: "/api/weather" };
```

- **`process.env.WEATHER_KEY`** exists only on the server. You enter it on the website of Netlify, not in a file.
- **`searchParams.set`** builds the address safely. With `"...?q=" + city`, a user could add more parameters.
- **Only `temperature`** is sent back, and not the whole answer of the service.

## Check the variables at the start

If a variable is missing, the app calls `undefined/api/products`. The error appears somewhere else, and nobody understands it. So check all of them in one place:

```ts
// src/env.ts
import { z } from "zod";

const envSchema = z.object({
  VITE_API_URL: z.url(),
  VITE_SHOW_BETA: z.stringbool().default(false),
  VITE_PAGE_SIZE: z.coerce.number().int().min(1).max(100).default(20),
});

export function readEnv(values: Record<string, unknown>) {
  const result = envSchema.safeParse(values);
  if (!result.success) {
    throw new Error(`The configuration is wrong:\n${z.prettifyError(result.error)}`);
  }
  return {
    apiUrl: result.data.VITE_API_URL,
    showBeta: result.data.VITE_SHOW_BETA,
    pageSize: result.data.VITE_PAGE_SIZE,
  };
}
```

```ts
// src/env.test.ts
import { expect, it } from "vitest";
import { readEnv } from "./env";

it("turns texts into real values", () => {
  expect(
    readEnv({
      VITE_API_URL: "https://api.example.com",
      VITE_SHOW_BETA: "true",
      VITE_PAGE_SIZE: "50",
    }),
  ).toEqual({ apiUrl: "https://api.example.com", showBeta: true, pageSize: 50 });
});

it("uses default values", () => {
  expect(readEnv({ VITE_API_URL: "https://api.example.com" })).toMatchObject({
    showBeta: false,
    pageSize: 20,
  });
});

it("names the missing variable", () => {
  expect(() => readEnv({})).toThrow("VITE_API_URL");
});
```

In the app: `export const env = readEnv(import.meta.env);`. This is like `@ConfigurationProperties` with `@Validated` in Spring.

**Why `z.stringbool()`?** Environment variables are always **texts**. And the text `"false"` is truthy! `if (import.meta.env.VITE_SHOW_BETA)` would be true for `"false"`. `stringbool` understands `"true"`, `"false"`, `"1"`, `"0"` and similar words.

## The files and Git

| File | Content | In Git? |
| --- | --- | --- |
| `.env` | Defaults for everybody, nothing secret | Yes |
| `.env.production` | Public values for the build | Yes |
| `.env.local` | Your own values | **No.** The `.gitignore` of Vite contains `*.local` |
| `.env.example` | Names without values, as an explanation | Yes |

In many projects outside of Vite, `.env` itself is secret. So look into `.gitignore` before you write something into it.

## A secret was published. What now?

It happens to good people too. The order is important:

1. **Make it invalid** and create a new one, immediately. This is the only step that helps.
2. **Look at the use** of the old key: has somebody used it?
3. Remove it from the code, and move it to the server.
4. Cleaning the Git history is only tidying up. Programs search public repositories all the time, and they were probably faster than you.

GitHub can look for known secrets and stop the push. You find it in the settings of the repository under **Secret scanning** and **Push protection**.

## Source maps

Source maps show your original code in the browser. They aren't a security hole by themselves, because the code could be read before too. But they are comfortable for others. Vite doesn't create them for the build by default. If you need them for error reports, use `build: { sourcemap: "hidden" }`, upload them to the error service, and don't publish them.

## Feature flags are not protection

```tsx
{env.showBeta && <NewCheckout />}
```

The code of `NewCheckout` is in the build even if the flag is off. A flag hides something unfinished. It doesn't protect something secret.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| "I'll put `VITE_` in front, then it works" | It works, and it is public |
| The secret key in a mobile app or a desktop app | The same problem. They can be unpacked too |
| A public key without a limit to your domain | Set the limit at the provider |
| `if (import.meta.env.VITE_X)` with `"false"` | Convert it with a schema |

## Exercises

**Exercise 1.** Which variables may start with `VITE_`: `API_URL`, `SMTP_PASSWORD`, `STRIPE_PUBLIC_KEY`, `JWT_SECRET`, `COMPANY_NAME`?

**Exercise 2.** How do you check before publishing that no secret is in the build? Use PowerShell.

**Exercise 3.** A colleague protects an internal page like this: `if (password === import.meta.env.VITE_ADMIN_PASSWORD)`. Explain two mistakes.

## Solutions

**Exercise 1.** `API_URL`, `STRIPE_PUBLIC_KEY` and `COMPANY_NAME`.

**Exercise 2.**

```powershell
npm run build
Select-String -Path dist\assets\*.js -Pattern "sk_|secret|password"
```

Some matches are harmless, for example the text of a label. Look at each one.

**Exercise 3.** The password is in the JavaScript file. And even without it, the user could skip the `if`, because the content of the page is already in the browser. The server must check the login and send the data only then.
