# Lesson 170: Publishing with Netlify and Vercel

Module 15, Chapter 1. The goal is to put an app online in ten minutes, and to know the settings that beginners usually forget.

## What do these services do?

Both watch your repository on GitHub. After each push, they build the app, copy `dist` to servers all over the world, and give you an address with HTTPS. For small projects, there are free plans. Look at the current limits and conditions on their websites, especially if you earn money with the project.

The website of this course runs on Netlify. Every new lesson that you read came online this way: `git push`, about one minute of waiting, finished.

| | Netlify | Vercel |
| --- | --- | --- |
| Settings in the project | `netlify.toml` | `vercel.json` |
| Fallback for SPAs | Must be set | Must be set |
| Preview for each pull request | Yes | Yes |
| Small server functions | Yes | Yes |
| Special strength | Simple, for all frameworks | Next.js, from the same company |

For a Vite app, the difference is small. Choose the one that you like.

## Netlify, step by step

1. Push your project to GitHub (Lesson 172).
2. On `app.netlify.com`: **Add new project**, then import an existing project, then GitHub.
3. Allow access **only to this repository**, not to all.
4. Netlify recognizes Vite: build command `npm run build`, folder `dist`.
5. Start the deploy.

Then add this file to the project. It is better than settings on the website, because it is in Git, and everybody can see it:

```toml
# netlify.toml
[build]
  command = "npm run build"
  publish = "dist"

[build.environment]
  NODE_VERSION = "26"

# 1. Requests to the API go to the backend
[[redirects]]
  from = "/api/*"
  to = "https://api.example.com/api/:splat"
  status = 200
  force = true

# 2. All other addresses belong to React Router
[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200

[[headers]]
  for = "/assets/*"
  [headers.values]
    Cache-Control = "public, max-age=31536000, immutable"

[[headers]]
  for = "/*"
  [headers.values]
    X-Content-Type-Options = "nosniff"
    Referrer-Policy = "strict-origin-when-cross-origin"
    X-Frame-Options = "DENY"
```

**Line by line:**

- **`status = 200`** means a **rewrite**: the address in the browser stays the same. `301` would be a redirect to another address.
- **The order is important.** The first rule that fits wins. If `/*` were first, the API would answer with `index.html`.
- **The API rule** is very useful: for the browser, everything has the same address. You need no CORS, and the session cookie works without special settings.
- **`:splat`** is the part that `*` stood for.
- **`immutable`**: the browser doesn't even ask if the file is still up to date (Lesson 168).
- A file that really exists is always sent first. So `/favicon.svg` isn't replaced by `index.html`.

::: tip From my own experience
While I was building this website, one of three headers didn't arrive, although the file was correct. I only noticed it because I checked. So after each change, look into the Network tab: click the first line, then "Response Headers".
:::

## Vercel, step by step

1. On `vercel.com`: **Add New**, then **Project**, and import the repository.
2. Vercel recognizes Vite. Start the deploy.

```json
// vercel.json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "rewrites": [
    { "source": "/api/(.*)", "destination": "https://api.example.com/api/$1" },
    { "source": "/(.*)", "destination": "/index.html" }
  ],
  "headers": [
    {
      "source": "/assets/(.*)",
      "headers": [{ "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }]
    },
    {
      "source": "/(.*)",
      "headers": [
        { "key": "X-Content-Type-Options", "value": "nosniff" },
        { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" },
        { "key": "X-Frame-Options", "value": "DENY" }
      ]
    }
  ]
}
```

It is the same content in another form. JSON allows no comments, so leave out the first line.

## The error that everybody has once

You publish the app. The first page works, and clicking through the app works too. Then you press **F5** on `/customers`:

```text
404 Page not found
```

Why? While you click, React Router changes the address **in the browser**. The server isn't asked. With F5, the browser asks the server for a file `/customers`, and there is no such file.

The rule `/* → /index.html` solves it: the server always sends the app, and React Router shows the right page. This is called **SPA fallback**.

It has a side effect: the server never answers 404 anymore. An unknown page gets status 200, and your app must show "Page not found" itself (Lesson 83).

## Environment variables

Enter them on the website: **Project configuration → Environment variables** (Netlify) or **Settings → Environment Variables** (Vercel). You can give different values for production and for previews.

Remember: names with `VITE_` are public, and after a change, a **new build** is necessary.

## Previews: the best feature

For each pull request, you get an own address, for example `https://deploy-preview-42--myapp.netlify.app`. So a tester or the customer can try the change **before** it is merged. Nobody has to install anything.

Three warnings:

- **Everybody with the link can see it**, unless you add a password (depends on your plan).
- **Never connect previews with the real database.** Use an own variable for the API address.
- Search engines shouldn't find them. Both services tell them so with a header.

## Going back

A release has a bad bug, and it is Friday evening. Don't search for the bug now. Go back first:

- **Netlify:** Deploys → choose the last good one → **Publish deploy**.
- **Vercel:** Deployments → the last good one → **Promote** or **Rollback**.

This takes seconds, because all old versions still exist. Then repair the bug calmly, with a test. But remember: the app goes back, the **database** doesn't.

## Your own domain

1. Buy a domain, for example `my-shop.com`.
2. Enter it on Netlify or Vercel.
3. Enter the DNS records that they show you, at the company where you bought the domain.
4. Wait. This can take minutes, and sometimes some hours. The HTTPS certificate is created automatically.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| 404 after F5 | SPA fallback |
| The build works locally, but not on the server: `Could not resolve "./button"` | Linux distinguishes capital letters |
| The API answers with HTML | The rule for `/api` stands after `/*`, or is missing |
| `npm ci` fails: the lockfile doesn't fit | Run `npm install`, and commit `package-lock.json` |
| Access to all repositories | Only the one that is needed |

## Exercises

**Exercise 1.** What is the difference between `status = 200` and `status = 301` in a redirect rule?

**Exercise 2.** `fetch("/api/customers")` fails with `Unexpected token '<'`. What happened?

**Exercise 3 (practice).** Publish one of your projects. Test: F5 on a page inside, an unknown address, and the response headers of a file in `/assets`.

## Solutions

**Exercise 1.** 200: the server sends another content, and the address stays. 301: the browser is sent to a new address and remembers it.

**Exercise 2.** The answer was HTML, and it begins with `<`. The fallback rule has answered instead of the API.

**Exercise 3.** Expected: the page appears again, "Page not found" from your app, and `cache-control: public, max-age=31536000, immutable`.
