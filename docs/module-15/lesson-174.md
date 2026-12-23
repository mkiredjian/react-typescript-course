# Lesson 174: After the release

Module 15, Chapter 2. The goal is to notice problems before the customers call, and to have a checklist for each release. This lesson also reviews Chapter 2.

## The app is online. And now?

On your computer, you see every error. At the customer, you see nothing. So you need four kinds of eyes:

| Question | Tool | Example |
| --- | --- | --- |
| Is it reachable? | **Uptime check** | A service opens the page every minute |
| Are there errors? | **Error tracking** | Sentry, or your own address `/api/client-errors` (Lesson 152) |
| Is it fast? | **Web Vitals** of real visitors | The values from Lesson 155 |
| Is it used? | **Statistics** | Only as much as you need, and respect privacy laws |

Begin with the first two. They cost an hour, and they are worth the most.

### Real speed values

The small library `web-vitals` measures with real visitors:

```ts
// src/vitals.ts
import { onCLS, onINP, onLCP } from "web-vitals";

for (const measure of [onCLS, onINP, onLCP]) {
  measure(({ name, value, rating }) => {
    navigator.sendBeacon(
      "/api/vitals",
      JSON.stringify({ name, value: Math.round(value * 1000) / 1000, rating }),
    );
  });
}
```

Look at the value that 75% of the visitors reach or beat, and not at the average.

### Which version has the error?

An error report is only useful if you know the version. Let the build write it into the app:

```ts
// vite.config.ts
define: { __VERSION__: JSON.stringify(process.env.APP_VERSION?.slice(0, 7) ?? "local") },
```

```ts
// src/version.d.ts
declare const __VERSION__: string;
```

`APP_VERSION` comes from the workflow in Lesson 173. On your own computer, the version is `local`. `define` replaces the word while building. Send it with each report, and show it small in the footer. Then a user can say on the phone: "At the bottom, there is `cbea29b`."

## Mini-project: "There is a new version"

Many people leave an internal tool open for days. They work with an old version, although you have repaired a bug this morning. We tell them, politely:

```ts
// src/checkVersion.ts
import { z } from "zod";

const versionSchema = z.object({ version: z.string() });

/** true if the server has another version than this page. */
export async function hasNewVersion(
  ownVersion: string,
  load: typeof fetch = fetch,
): Promise<boolean> {
  try {
    const response = await load("/version.json", { cache: "no-store" });
    if (!response.ok) return false;
    const { version } = versionSchema.parse(await response.json());
    return version !== ownVersion;
  } catch {
    return false; // no connection is not a new version
  }
}
```

```tsx
// src/UpdateNotice.tsx
import { useEffect, useEffectEvent, useState } from "react";

type Props = {
  /** Asks the server. */
  check: () => Promise<boolean>;
  onReload: () => void;
  intervalMs?: number;
};

function UpdateNotice({ check, onReload, intervalMs = 5 * 60_000 }: Props) {
  const [isAvailable, setIsAvailable] = useState(false);

  const checkNow = useEffectEvent(async () => {
    if (document.visibilityState === "hidden") return;
    if (await check()) setIsAvailable(true);
  });

  useEffect(() => {
    if (isAvailable) return;
    const handleCheck = () => void checkNow();
    const timer = setInterval(handleCheck, intervalMs);
    document.addEventListener("visibilitychange", handleCheck);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", handleCheck);
    };
  }, [isAvailable, intervalMs]);

  return (
    <div role="status">
      {isAvailable && (
        <p className="card">
          There is a new version. <button onClick={onReload}>Load it now</button>
        </p>
      )}
    </div>
  );
}

export default UpdateNotice;
```

- **It never reloads by itself.** The user could be in the middle of a form. It only offers it.
- **`visibilitychange`**: when somebody comes back to the tab after lunch, we check immediately. In a hidden tab, we don't ask at all.
- **After the first hit, it stops.** Then there is nothing more to find out.
- **Errors are silent.** A missing connection is not a reason for a message here.

The file `version.json` is created in the workflow, before the build:

```yaml
- run: echo "{\"version\":\"${APP_VERSION::7}\"}" > public/version.json
```

In the app:

```tsx
<UpdateNotice
  check={() => hasNewVersion(__VERSION__)}
  onReload={() => window.location.reload()}
/>
```

Try it. The page asks every two seconds here:

```tsx
// src/UpdateDemo.tsx
import { useState } from "react";
import UpdateNotice from "./UpdateNotice";
import { hasNewVersion } from "./checkVersion";

function UpdateDemo() {
  const [own, setOwn] = useState("a1b2c3d");
  const [server, setServer] = useState("a1b2c3d");

  return (
    <>
      <p>
        Version of this page: <code>{own}</code>
        <br />
        Version on the server: <code>{server}</code>
      </p>
      <button onClick={() => setServer(Math.random().toString(16).slice(2, 9))}>
        Publish a new version
      </button>
      <UpdateNotice
        key={own}
        check={() => hasNewVersion(own, async () => Response.json({ version: server }))}
        onReload={() => setOwn(server)}
        intervalMs={2000}
      />
    </>
  );
}

export default UpdateDemo;
```

<LiveDemo name="l174-1/UpdateDemo" />

```tsx
// src/update.test.tsx
import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import UpdateNotice from "./UpdateNotice";
import { hasNewVersion } from "./checkVersion";

describe("hasNewVersion", () => {
  it.each([
    { name: "same version", answer: () => Response.json({ version: "a" }), expected: false },
    { name: "new version", answer: () => Response.json({ version: "b" }), expected: true },
    { name: "missing file", answer: () => new Response("", { status: 404 }), expected: false },
    { name: "HTML instead of JSON", answer: () => new Response("<html>"), expected: false },
  ])("$name → $expected", async ({ answer, expected }) => {
    expect(await hasNewVersion("a", async () => answer())).toBe(expected);
  });

  it("stays calm without a connection", async () => {
    expect(await hasNewVersion("a", () => Promise.reject(new TypeError()))).toBe(false);
  });
});

describe("UpdateNotice", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("asks regularly, and stops after the first hit", async () => {
    const check = vi.fn<() => Promise<boolean>>().mockResolvedValue(false);
    render(<UpdateNotice check={check} onReload={vi.fn()} intervalMs={1000} />);
    const wait = (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));

    await wait(2000);
    expect(check).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();

    check.mockResolvedValue(true);
    await wait(1000);
    expect(screen.getByRole("button", { name: "Load it now" })).toBeVisible();

    await wait(60_000);
    expect(check).toHaveBeenCalledTimes(3);
  });
});
```

## Checklist before the first release

**It works**

- [ ] `npm run build` and `npm run preview`: click through everything once
- [ ] F5 on a page inside, and an unknown address
- [ ] On a real phone, not only in a small window
- [ ] In Safari or on an iPhone, if your customers use it
- [ ] With "Slow 4G", and without a connection

**It is safe**

- [ ] HTTPS, and the security headers arrive
- [ ] No secret in `dist` (Lesson 149)
- [ ] The server checks every permission
- [ ] `npm audit --omit=dev`

**It is complete**

- [ ] `<title>`, a description and an icon in `index.html`
- [ ] `lang` in `<html>` is right
- [ ] Error page and "Page not found"
- [ ] Imprint, privacy information and cookies, as the law in your country requires. Ask an expert for this

**We notice problems, and can go back**

- [ ] Errors are reported, with the version
- [ ] Somebody receives the messages
- [ ] We have **tried** once to go back to the last version
- [ ] There is a backup of the database, and we have **tried** to restore it

The last two points are the most important ones. A backup that has never been tested isn't a backup.

## When something goes wrong

1. **Stop the damage:** go back to the last good version. This takes a minute.
2. **Inform:** one short sentence to the people concerned. "Orders are not possible at the moment. We are working on it. Next message at 15:00."
3. **Find the reason,** calmly. With a test that shows the bug (Lesson 145).
4. **Learn from it:** what happened, why did no check find it, and what do we change? Ask about the **process**, not about a guilty person. If people are afraid, they hide mistakes, and then nobody learns anything. In English, this is called a blameless postmortem.

## Common mistakes

| Mistake | Better |
| --- | --- |
| Release on Friday at 5 p.m. | When you are still there for some hours |
| 200 error messages a day that nobody reads | Repair or filter them, until each new one is important |
| The page reloads by itself | Ask the user |
| Only watching the server | Most errors in a React app happen in the browser |

## Exercises

**Exercise 1.** A customer reports: "The page is white". You can't see it on your computer. Which three things do you ask or check?

**Exercise 2.** Why does `UpdateNotice` use `cache: "no-store"`?

**Exercise 3.** The new version of your app needs a new field in the API. In which order do you publish the frontend and the backend?

## Solutions

**Exercise 1.** The error report with the version (is there an old tab?), the browser and its version, and the Console or a picture of it. Also ask whether a reload helps.

**Exercise 2.** The browser must not answer from its own memory. Otherwise it would always find the old version.

**Exercise 3.** First the backend, in such a way that the **old** frontend still works, so the field is optional. Then the frontend. Later, when no old tab is open anymore, the field may become required. The other way round, everybody would have an error in between.

## Chapter 2 review

**Key takeaways**

- `main` always works. Each change is a small branch with a pull request.
- What others already have is undone with `revert`. `reflog` saves almost everything.
- A computer checks every change: types, lint, tests, build, E2E.
- Small, frequent releases are safer than large, rare ones.
- You need to notice errors, know the version, and be able to go back quickly.

**Terminology**

| Term | Meaning |
| --- | --- |
| Pull request | A suggestion for a change, with checks and a review |
| Squash | All commits of a branch become one |
| CI | Automatic checks for every change |
| CD | Automatic releases |
| Rollback | Going back to an old version |
| Feature flag | A switch for code that is already online |
| Postmortem | Learning from a failure |

**Knowledge assessment**

1. Why is `--force-with-lease` better than `--force`?
2. Netlify publishes `main` automatically. How do you prevent a broken version from going online?
3. What does `permissions: contents: read` protect you from?
4. Why does an error report need the version?
5. What do you do **first** if a release breaks something?

::: details Show the answers
1. It stops if somebody else has pushed something that you don't know.
2. With a ruleset: only pull requests with green checks may be merged into `main`.
3. If something bad runs in the workflow, it can't change the repository.
4. Otherwise you don't know if the bug is still there, or only in an old tab.
5. Go back to the last good version.
:::

## Module 15 is complete

All 15 modules are finished! You can plan, build, test, protect and publish a React app. Only one thing is missing: doing all of it together, once from the beginning to the end. In **Project 5**, you build a full-stack app: frontend, REST API, database, login, tests and release.
