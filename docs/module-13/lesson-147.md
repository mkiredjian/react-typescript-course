# Lesson 147: XSS, foreign code in your page

Module 13, Chapter 1. The goal is to know the few places where React doesn't protect you, and to close them.

## What is XSS?

**XSS** (cross-site scripting) means: an attacker manages to run **their** JavaScript in **your** page.

Why is this so bad? The browser can't see a difference. The foreign code may do everything that your code may do: read the page, send requests with the login of the user, or show a false login form.

The usual way: a user writes a comment. The comment contains code. Everybody who reads the comment runs it.

<video controls preload="none" poster="/videos/lesson-147-demo-1.jpg" src="/videos/lesson-147-demo-1.mp4"></video>

## React protects you

```tsx
const comment = `<img src="x" onerror="alert('attack')">`;

return <p>{comment}</p>;
```

The user sees the text `<img src="x" ...>`, and nothing happens. React puts values in `{}` into the page **as text**, never as HTML. This is called **escaping**. It also works for attributes such as `title={comment}`.

So in a normal React app, XSS is already impossible in 95% of all places. There are three exceptions.

## Exception 1: `dangerouslySetInnerHTML`

Sometimes you really have HTML, for example from a text editor or a CMS. React has a property for that, and its name is a warning:

```tsx
<div dangerouslySetInnerHTML={{ __html: article.html }} />
```

Now the protection is off. The solution is to **clean** the HTML first. The library **DOMPurify** removes everything that could run:

```powershell
npm install dompurify
```

```ts
// src/cleanHtml.ts
import DOMPurify from "dompurify";

/** Keeps simple formatting and removes everything else. */
export function cleanHtml(html: string): string {
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ["p", "br", "b", "strong", "i", "em", "ul", "ol", "li", "a", "code"],
    ALLOWED_ATTR: ["href"],
  });
}
```

```tsx
// src/RichText.tsx
import { useMemo } from "react";
import { cleanHtml } from "./cleanHtml";

/** The only component of the app that may use dangerouslySetInnerHTML. */
function RichText({ html }: { html: string }) {
  const clean = useMemo(() => ({ __html: cleanHtml(html) }), [html]);
  return <div dangerouslySetInnerHTML={clean} />;
}

export default RichText;
```

- **A list of allowed things**, not a list of forbidden ones. Nobody knows all dangerous tags.
- **One component for the whole app.** If you search for `dangerouslySetInnerHTML` in the project, you should find exactly one place.
- **Clean when you show it.** Even if the server has cleaned it already, this is a second layer.

See the difference. The "attack" here only changes the picture into a text:

```tsx
// src/XssLab.tsx
import { useState } from "react";
import RichText from "./RichText";

// Fixed examples. A real attacker would write more dangerous code
const comments: Record<string, string> = {
  "A nice comment": "I <b>love</b> this product!",
  "Image with an error": `Hello <img src="x" onerror="this.replaceWith('💥 Foreign code is running!')">`,
  "Link with code": `<a href="javascript:void(document.title='Hacked')">Win a prize</a>`,
  "False form": `<form action="https://evil.example">Please log in again: <input placeholder="Password"></form>`,
};

function XssLab() {
  const [name, setName] = useState("Image with an error");
  const html = comments[name];

  return (
    <>
      <label>
        Comment:{" "}
        <select value={name} onChange={(event) => setName(event.target.value)}>
          {Object.keys(comments).map((key) => (
            <option key={key}>{key}</option>
          ))}
        </select>
      </label>
      <h4>As text: {"{html}"}</h4>
      <div className="card">{html}</div>
      <h4>❌ dangerouslySetInnerHTML without cleaning</h4>
      <div className="card" key={name} dangerouslySetInnerHTML={{ __html: html }} />
      <h4>✅ Cleaned with DOMPurify</h4>
      <div className="card">
        <RichText html={html} />
      </div>
    </>
  );
}

export default XssLab;
```

<LiveDemo name="l147-1/XssLab" />

Look at the last example too. It contains **no JavaScript**, but a false form is dangerous enough. This is why the list of allowed tags is short.

**Is a `<script>` tag dangerous here?** Surprisingly not: browsers don't run `<script>` that was inserted with `innerHTML`. But this doesn't protect you, as `onerror` shows.

## Exception 2: addresses

A link can contain code instead of an address: `javascript:...`. Imagine that users can enter their website:

```tsx
<a href={user.website}>Website</a>
```

React 19 blocks addresses with `javascript:`. But don't rely on that alone. Other addresses are also a problem, for example `data:`, and your data may be used in other places too. So check the address:

```ts
// src/safeUrl.ts

/** Returns a complete http(s) address, or null. */
export function safeUrl(text: string): string | null {
  if (!URL.canParse(text)) return null;
  const url = new URL(text);
  return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
}
```

```tsx
// src/UserWebsite.tsx
import { safeUrl } from "./safeUrl";

function UserWebsite({ address }: { address: string }) {
  const url = safeUrl(address);
  if (!url) return <span>{address}</span>;

  return (
    <a href={url} target="_blank" rel="noopener noreferrer nofollow">
      {new URL(url).hostname}
    </a>
  );
}

export default UserWebsite;
```

We show the **hostname**, so the user sees where the link goes. `rel="noopener noreferrer"` gives the new page no connection to yours, and doesn't tell it where the visitor came from.

## Exception 3: around React

```ts
element.innerHTML = text;           // the same danger as above
eval(text);                         // runs text as a program
new Function(text);                 // the same
document.write(text);
```

You don't need any of these in a React app. If you use a library that changes the page itself (a chart, a map, an editor), look at whether it treats your texts as HTML. For popups on maps, for example, this is common.

**Markdown** is HTML in disguise. The library `react-markdown` creates React elements and doesn't show HTML inside the text by default. With other libraries, clean the result with DOMPurify.

## The tests

```tsx
// src/security.test.tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import UserWebsite from "./UserWebsite";
import { cleanHtml } from "./cleanHtml";
import { safeUrl } from "./safeUrl";

describe("cleanHtml", () => {
  it("keeps the formatting", () => {
    expect(cleanHtml("<p>I <b>love</b> it</p>")).toBe("<p>I <b>love</b> it</p>");
  });

  it.each([
    `<img src="x" onerror="attack()">`,
    `<script>attack()</script>`,
    `<b onclick="attack()">x</b>`,
    `<a href="javascript:attack()">x</a>`,
    `<svg><script>attack()</script></svg>`,
    `<iframe src="https://evil.example"></iframe>`,
    `<form action="https://evil.example"><input></form>`,
    `<p style="position:fixed;inset:0">x</p>`,
  ])("makes %s harmless", (html) => {
    expect(cleanHtml(html)).not.toMatch(/attack|evil|script|onerror|style|<(img|input|form)/);
  });
});

describe("safeUrl", () => {
  it("accepts normal addresses", () => {
    expect(safeUrl("https://example.com/a?b=1")).toBe("https://example.com/a?b=1");
  });

  it.each([
    "javascript:attack()",
    " JavaScript:attack()",
    "java\nscript:attack()",
    "data:text/html,<script>attack()</script>",
    "example.com",
    "",
  ])("refuses '%s'", (text) => {
    expect(safeUrl(text)).toBeNull();
  });

  it("shows a refused address only as text", () => {
    render(<UserWebsite address="javascript:attack()" />);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});

it("React itself blocks javascript: addresses", () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  render(<a href="javascript:attack()">x</a>);

  expect(screen.getByText("x").getAttribute("href")).toContain("React has blocked");
});
```

The addresses with capital letters and with a line break are typical tricks. A check such as `text.startsWith("javascript:")` would not find them. `new URL` reads the address like the browser, so it isn't fooled.

## A second wall: Content Security Policy

What if something gets through nevertheless? The server can tell the browser which code may run. This is a header of the HTML page, called **CSP** (Content Security Policy):

```text
Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline';
  img-src 'self' https://images.example.com; connect-src 'self' https://api.example.com;
  object-src 'none'; base-uri 'self'; frame-ancestors 'none'
```

| Part | Meaning |
| --- | --- |
| `script-src 'self'` | Only scripts from my own server. `onerror="..."` and scripts in the HTML don't run |
| `connect-src` | Where the app may send requests. Foreign code can't send data elsewhere with `fetch` |
| `frame-ancestors 'none'` | Nobody may show my page inside their page |
| `'unsafe-inline'` for styles | Needed by libraries such as styled-components and MUI |

A built Vite app has its code in files, so `script-src 'self'` works well. Start with the header `Content-Security-Policy-Report-Only`. It blocks nothing, and only reports what **would** be blocked. In Module 15, you see where to write such headers. This website already sends three simple ones: `X-Content-Type-Options`, `Referrer-Policy` and `X-Frame-Options` (the older form of `frame-ancestors`). You find them in the Network tab, if you click the first line and look at "Response Headers".

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Removing `<script>` with `replace` | There are hundreds of other ways. Use DOMPurify |
| Cleaning, and then changing the HTML again | Clean at the very end |
| `dangerouslySetInnerHTML` for a line break | `white-space: pre-line` in CSS |
| "The text comes from our own database" | And who wrote it into the database? |

## Exercises

**Exercise 1.** Which lines are dangerous if `text` comes from a user?

- a) `<p title={text}>{text}</p>`
- b) `<div dangerouslySetInnerHTML={{ __html: text }} />`
- c) `<a href={text}>Link</a>`
- d) `<img src={text} alt="" />`

**Exercise 2.** A user writes several lines. The line breaks aren't visible. A colleague suggests `dangerouslySetInnerHTML={{ __html: text.replaceAll("\n", "<br>") }}`. What do you say?

**Exercise 3.** Search terms should be marked in yellow in a result. Write it without `dangerouslySetInnerHTML`.

## Solutions

**Exercise 1.** b is clearly dangerous. c should be checked with `safeUrl`. d doesn't run code, but the browser contacts a foreign server, and that one learns the IP address of your visitor. a is safe.

**Exercise 2.** That opens an XSS hole for a line break. In CSS, `white-space: pre-line` does the same thing safely.

**Exercise 3.**

```tsx
function Highlight({ text, term }: { text: string; term: string }) {
  const index = term === "" ? -1 : text.toLowerCase().indexOf(term.toLowerCase());
  if (index === -1) return <>{text}</>;

  return (
    <>
      {text.slice(0, index)}
      <mark>{text.slice(index, index + term.length)}</mark>
      {text.slice(index + term.length)}
    </>
  );
}
```

React puts all three parts into the page as text. This version marks the first match.
