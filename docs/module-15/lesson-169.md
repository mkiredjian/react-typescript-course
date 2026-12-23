# Lesson 169: Different environments

Module 15, Chapter 1. The goal is to run the same app for development, testing and production, without changing the code.

## Why several environments?

| Environment | For whom? | Data |
| --- | --- | --- |
| **Development** | You | Invented |
| **Staging** (test) | Colleagues, testers, the customer | Invented, but realistic |
| **Production** | Everybody | Real |

Only a few things are different: the address of the API, the key of the error service, a visible label "TEST". In Spring, you use profiles for this: `application-staging.yml`.

## Way 1: Vite modes

Vite reads files depending on the **mode**:

```text
.env                 always
.env.development     npm run dev
.env.staging         vite build --mode staging
.env.production      vite build
.env.local           always, only on your computer, not in Git
```

A more special file wins. And a real variable of the system wins over all files. This is useful on build servers.

```text
# .env.staging
VITE_API_URL=https://api.staging.example.com
VITE_LABEL=TEST
```

```json
"scripts": {
  "build": "tsc -b && vite build",
  "build:staging": "tsc -b && vite build --mode staging"
}
```

**An important detail:** the value is written into the JavaScript while **building**. So staging and production are two different builds. If you change a variable later, you must build again.

Mode and `import.meta.env.PROD` are not the same. `vite build --mode staging` creates a real production build, with `PROD === true`. Only `import.meta.env.MODE` is `"staging"`.

Check the variables at the start, as in Lesson 149.

## Way 2: one build for all

Many companies have a rule: **"What was tested is exactly what goes online."** With way 1, that isn't quite true, because it is built twice. Then the app must read its settings while **starting**:

```json
// public/config.json
{ "apiUrl": "/api", "label": "" }
```

Files in `public` are copied without a change and without a hash. On each server, there is a different `config.json`, but the rest is identical.

```ts
// src/config.ts
import { z } from "zod";

const configSchema = z.object({
  apiUrl: z.string().min(1),
  label: z.string().max(20).default(""),
});

export type Config = z.infer<typeof configSchema>;

export async function loadConfig(load: typeof fetch = fetch): Promise<Config> {
  const response = await load("/config.json", { cache: "no-cache" });
  const type = response.headers.get("Content-Type") ?? "";
  if (!response.ok || !type.includes("json")) {
    throw new Error("config.json is missing on this server");
  }
  return configSchema.parse(await response.json());
}
```

```tsx
// src/ConfigProvider.tsx
import { createContext, use } from "react";
import type { ReactNode } from "react";
import type { Config } from "./config";

const ConfigContext = createContext<Config | null>(null);

export function ConfigProvider({ config, children }: { config: Config; children: ReactNode }) {
  return (
    <ConfigContext value={config}>
      {config.label && (
        <p
          style={{
            margin: 0,
            padding: 4,
            background: "#fde68a",
            color: "#111",
            textAlign: "center",
          }}
        >
          {config.label}
        </p>
      )}
      {children}
    </ConfigContext>
  );
}

// oxlint-disable-next-line react/only-export-components -- belongs to the provider
export function useConfig(): Config {
  const config = use(ConfigContext);
  if (!config) throw new Error("useConfig needs a <ConfigProvider>");
  return config;
}
```

And in `main.tsx`, the app starts only when the settings are there:

```tsx
const root = createRoot(document.getElementById("root")!);

try {
  const config = await loadConfig();
  root.render(
    <ConfigProvider config={config}>
      <App />
    </ConfigProvider>,
  );
} catch (error) {
  report(error, "start");
  root.render(<p role="alert">The app can't start at the moment. Please try again later.</p>);
}
```

- **`type.includes("json")`** looks strange, but it is important. If `config.json` is missing, an SPA server doesn't send 404. It sends `index.html` with status 200! Without this check, you would see `Unexpected token '<'`, and search for a long time.
- **`cache: "no-cache"`** asks the server every time if there is something new.
- The label "TEST" at the top prevents an expensive mistake: somebody deletes real data and thinks it is the test system.

Try it with three servers:

```tsx
// src/ConfigDemo.tsx
import { useState } from "react";
import { ConfigProvider, useConfig } from "./ConfigProvider";
import { loadConfig } from "./config";
import type { Config } from "./config";

const servers: Record<string, () => Response> = {
  Production: () => Response.json({ apiUrl: "/api" }),
  Staging: () => Response.json({ apiUrl: "https://api.staging.example.com", label: "TEST" }),
  "Without config.json": () =>
    new Response("<!doctype html>...", { headers: { "Content-Type": "text/html" } }),
};

function App() {
  const { apiUrl } = useConfig();
  return (
    <p>
      The app talks to <code>{apiUrl}</code>
    </p>
  );
}

function ConfigDemo() {
  const [result, setResult] = useState<Config | string>("Choose a server");

  async function start(name: string) {
    try {
      setResult(await loadConfig(async () => servers[name]()));
    } catch (error) {
      setResult(error instanceof Error ? error.message : "Unknown error");
    }
  }

  return (
    <>
      {Object.keys(servers).map((name) => (
        <button key={name} onClick={() => start(name)}>
          {name}
        </button>
      ))}
      <div className="card">
        {typeof result === "string" ? (
          <p role="status">{result}</p>
        ) : (
          <ConfigProvider config={result}>
            <App />
          </ConfigProvider>
        )}
      </div>
    </>
  );
}

export default ConfigDemo;
```

<LiveDemo name="l169-1/ConfigDemo" />

```tsx
// src/config.test.tsx
import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { ConfigProvider } from "./ConfigProvider";
import { loadConfig } from "./config";

it("reads the settings, and uses defaults", async () => {
  const config = await loadConfig(async () => Response.json({ apiUrl: "/api" }));
  expect(config).toEqual({ apiUrl: "/api", label: "" });
});

it("recognizes index.html instead of the settings", async () => {
  const html = new Response("<!doctype html>", { headers: { "Content-Type": "text/html" } });
  await expect(loadConfig(async () => html)).rejects.toThrow("config.json is missing");
});

it("shows the label only on test systems", () => {
  const { rerender } = render(
    <ConfigProvider config={{ apiUrl: "/", label: "TEST" }}>x</ConfigProvider>,
  );
  expect(screen.getByText("TEST")).toBeVisible();

  rerender(<ConfigProvider config={{ apiUrl: "/", label: "" }}>x</ConfigProvider>);
  expect(screen.queryByText("TEST")).not.toBeInTheDocument();
});
```

## Which way?

| | Modes (`VITE_...`) | `config.json` |
| --- | --- | --- |
| Good for | Netlify, Vercel, small projects | Docker, own servers, strict release rules |
| Start of the app | Immediately | One more small request |
| Changing a value | Build again | Change a file |
| Secret? | **No** | **No.** Everybody can open `/config.json` |

**The simplest solution is a third one:** if the app and the API have the same address, as in Project 4 with `/api`, you need no address at all. The server decides where `/api` goes. In the next two lessons, we use exactly that.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `if (location.hostname === "staging...")` in the code | Settings from outside |
| Staging uses the real database | A separate one. And never real customer data |
| A new variable is missing on the server | Check at the start, and add it to `.env.example` |
| Staging looks exactly like production | A visible label |

## Exercises

**Exercise 1.** You change `VITE_API_URL` on the website of your hoster, and nothing happens. Why?

**Exercise 2.** Which way do you choose for an app that is delivered to 30 customers as a Docker image?

**Exercise 3.** Why does the app show a message, and not a white page, if `config.json` is broken?

## Solutions

**Exercise 1.** The value is written into the files while building. Start a new build.

**Exercise 2.** `config.json`. All customers get the same image, and each one has its own file.

**Exercise 3.** Because of `try/catch` around the start. No error boundary is active yet, since nothing has been rendered.
