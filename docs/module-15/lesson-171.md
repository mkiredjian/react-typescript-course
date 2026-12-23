# Lesson 171: Your own server with Nginx

Module 15, Chapter 1. The goal is to run an app on a normal Linux server, and to understand what a web server does. This lesson also reviews Chapter 1.

## When do you need this?

Many companies don't want to use Netlify: the data must stay in the house, or there is a server already. The good news: a built React app is only a folder with files. **Any** web server can deliver it: Nginx, Apache, IIS or Tomcat.

**Nginx** (say "engine x") is one of the most widely used web servers. It is small, fast, and a good companion for Spring Boot:

```text
                        ┌──► /assets/..., /     files from /var/www/admin
Browser ──HTTPS──► Nginx
                        └──► /api/...           Spring Boot on port 8080
```

The browser sees only one address. So there is no CORS problem, and the cookies work.

## The configuration

```nginx
# /etc/nginx/conf.d/admin.conf
server {
  listen 80;
  server_name admin.example.com;

  root /var/www/admin;
  index index.html;

  # Compress text files
  gzip on;
  gzip_types text/css application/javascript application/json image/svg+xml;

  # 1. The API: pass on to Spring Boot
  location /api/ {
    proxy_pass http://127.0.0.1:8080;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }

  # 2. Files with a hash: keep them for a year
  location /assets/ {
    try_files $uri =404;
    add_header Cache-Control "public, max-age=31536000, immutable";
  }

  # 3. Everything else: the file, or the app
  location / {
    try_files $uri /index.html;
    add_header Cache-Control "no-cache";
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    add_header X-Frame-Options "DENY" always;
  }
}
```

**Line by line:**

1. **`location`** says for which addresses a block is valid. The longest match wins, so the order isn't important here, unlike with Netlify.
2. **`proxy_pass`** sends the request to another program. There is no `/` at the end, so the path stays complete: `/api/customers`.
3. **`X-Forwarded-...`** tells Spring who really asks, and that the browser uses HTTPS. In Spring, add `server.forward-headers-strategy=framework`. Otherwise, redirects can go to `http://`.
4. **`try_files $uri /index.html`** is the SPA fallback: "Is there a file with this name? If not, take `index.html`."
5. **`try_files $uri =404`** for `/assets/`: here there must be **no** fallback! An old tab asks for a file that doesn't exist anymore. If it gets HTML instead of JavaScript, the browser reports a confusing error about the "MIME type". A clean 404 is recognized by `vite:preloadError` (Lesson 168).
6. **`no-cache`** doesn't mean "don't save". It means "save it, but ask before you use it". This is right for `index.html`.

A trap: if a `location` has its own `add_header`, it doesn't inherit any from outside. That is why the headers stand inside the block.

## Which file does the server send?

Here you can try the rules, with and without the fallback:

```ts
// src/webServer.ts
const files = [
  "/index.html",
  "/favicon.svg",
  "/assets/index-8OdPWJUe.js",
  "/assets/index-kacaWSYG.css",
];

export type Answer = { status: number; what: string; cache: string };

/** Decides like the Nginx configuration of this lesson. */
export function answer(path: string, hasFallback: boolean): Answer {
  if (path.startsWith("/api/")) {
    return { status: 200, what: "the answer of Spring Boot", cache: "decided by the API" };
  }
  const file = path === "/" ? "/index.html" : path;
  if (path.startsWith("/assets/")) {
    return files.includes(file)
      ? { status: 200, what: file, cache: "one year" }
      : { status: 404, what: "nothing", cache: "-" };
  }
  if (files.includes(file)) return { status: 200, what: file, cache: "ask every time" };
  if (hasFallback) return { status: 200, what: "/index.html", cache: "ask every time" };
  return { status: 404, what: "nothing", cache: "-" };
}
```

```tsx
// src/ServerDemo.tsx
import { useState } from "react";
import { answer } from "./webServer";

const examples = [
  "/",
  "/customers",
  "/favicon.svg",
  "/assets/index-8OdPWJUe.js",
  "/assets/index-OLD.js",
  "/api/customers",
];

function ServerDemo() {
  const [path, setPath] = useState("/customers");
  const [hasFallback, setHasFallback] = useState(false);
  const { status, what, cache } = answer(path, hasFallback);

  return (
    <>
      <label>
        Address <input value={path} size={28} onChange={(event) => setPath(event.target.value)} />
      </label>
      <p>
        {examples.map((example) => (
          <button key={example} onClick={() => setPath(example)}>
            {example}
          </button>
        ))}
      </p>
      <label>
        <input
          type="checkbox"
          checked={hasFallback}
          onChange={(event) => setHasFallback(event.target.checked)}
        />{" "}
        try_files $uri /index.html
      </label>
      <p role="status">
        <strong>{status}</strong>: {what}
        <br />
        Keep in the browser: {cache}
      </p>
    </>
  );
}

export default ServerDemo;
```

<LiveDemo name="l171-1/ServerDemo" />

```ts
// src/webServer.test.ts
import { expect, it } from "vitest";
import { answer } from "./webServer";

it.each([
  { path: "/customers", hasFallback: false, status: 404, what: "nothing" },
  { path: "/customers", hasFallback: true, status: 200, what: "/index.html" },
  { path: "/favicon.svg", hasFallback: true, status: 200, what: "/favicon.svg" },
  { path: "/assets/index-OLD.js", hasFallback: true, status: 404, what: "nothing" },
])("$path (fallback: $hasFallback) → $status", ({ path, hasFallback, status, what }) => {
  expect(answer(path, hasFallback)).toMatchObject({ status, what });
});
```

## Bringing the files to the server

On Rocky Linux, AlmaLinux or RHEL:

```bash
sudo dnf install nginx
sudo mkdir -p /var/www/admin
sudo systemctl enable --now nginx
```

From your Windows computer:

```powershell
npm run build
scp -r dist/* user@admin.example.com:/tmp/admin-new/
```

And on the server:

```bash
sudo cp -r /tmp/admin-new/* /var/www/admin/
sudo nginx -t                  # checks the configuration
sudo systemctl reload nginx    # takes it over without a break
```

**Always `nginx -t` first.** With a mistake in the configuration, a restart would stop all websites on this server.

If you see "403 Forbidden" although everything is right, SELinux is often the reason: `sudo restorecon -Rv /var/www/admin`. And so that Nginx may talk to Spring: `sudo setsebool -P httpd_can_network_connect 1`.

### Releases without a break

If you overwrite the files, there is a moment with a mixture of old and new. A better way is a folder for each version, and a link to the current one:

```text
/var/www/admin/
├── releases/
│   ├── 2026-12-22/
│   └── 2026-12-23/
└── current → releases/2026-12-23
```

```bash
ln -sfn /var/www/admin/releases/2026-12-23 /var/www/admin/current
```

`root` then points to `/var/www/admin/current`. The switch takes no time, and going back is the same command with yesterday's folder.

## HTTPS

Never publish an app without HTTPS. With **Let's Encrypt**, the certificates are free:

```bash
sudo dnf install certbot python3-certbot-nginx
sudo certbot --nginx -d admin.example.com
```

On RHEL and its relatives, Certbot is in the additional package source EPEL. Certbot changes the configuration itself, redirects `http` to `https`, and renews the certificate. Check it with `sudo certbot renew --dry-run`.

## With Docker

```dockerfile
# Dockerfile
FROM node:26-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
```

- **Two stages:** the first one builds with Node.js. The second one contains only Nginx and the finished files. The image is small, and there is no source code in it.
- **`package.json` first, then the rest:** Docker keeps the result of `npm ci` as long as the packages don't change. It is the same trick as with `pom.xml`.
- In this image, `root` is `/usr/share/nginx/html`. And `127.0.0.1` in `proxy_pass` must become the name of the other container, for example `http://backend:8080`.
- Create a `.dockerignore` with `node_modules` and `dist`.

This image also runs in Kubernetes. Use `config.json` (Lesson 169) as a ConfigMap, and each environment has its own settings.

## Without Nginx: the files in Spring Boot

For small internal tools, there is an even simpler way. Copy `dist` to `src/main/resources/static`, and Spring delivers it. Then you have **one** JAR for everything. You need the fallback here too:

```java
@Controller
class SpaController {
  // Addresses without a dot belong to React Router
  @GetMapping({ "/{path:[^\\.]*}", "/customers/**", "/team/**" })
  String index() {
    return "forward:/index.html";
  }
}
```

The disadvantage: each change of a color needs a new release of the backend.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| 404 after F5 | `try_files $uri /index.html` |
| Users still see the old version after a release | `index.html` is kept too long. `no-cache` |
| `Failed to load module script: Expected a JavaScript module... MIME type "text/html"` | The fallback has answered for a missing file in `/assets/` |
| 502 Bad Gateway | Spring isn't running, or the port is wrong |
| `proxy_pass http://127.0.0.1:8080/;` with a `/` at the end | Then `/api/` is cut off |

## Exercises

**Exercise 1.** Why is there no fallback in the block `/assets/`?

**Exercise 2.** After a release, some users see the old version for days. Which header is wrong, and for which file?

**Exercise 3.** Write a rule: `/docs/` shows files from `/var/www/manual`.

## Solutions

**Exercise 1.** A missing JavaScript file must be recognized as missing. With HTML and status 200, the browser gets something that it can't run.

**Exercise 2.** `index.html` is sent with a long `max-age`. It needs `no-cache`.

**Exercise 3.**

```nginx
location /docs/ {
  alias /var/www/manual/;
}
```

With `alias`, `/docs/` is replaced by the folder. With `root`, Nginx would look for `/var/www/manual/docs/`.

## Chapter 1 review

**Key takeaways**

- The build is another app: small, fast, without warnings. Test it with `npm run preview`.
- Files with a hash: keep them for a year. `index.html`: ask every time.
- `VITE_` values are fixed at the build. `config.json` is read at the start.
- Every server for an SPA needs a fallback, but not for `/assets/`.
- The same address for the app and the API saves you CORS and cookie problems.

**Terminology**

| Term | Meaning |
| --- | --- |
| Bundle, chunk | The files that the build creates |
| Hash | A part of the name that depends on the content |
| SPA fallback | Unknown addresses get `index.html` |
| Rewrite | Another content, but the same address |
| Reverse proxy | A server that passes requests on to others |
| Staging | A test system that is similar to production |

**Knowledge assessment**

1. What happens when a user presses F5 on `/customers` without a fallback?
2. Which two caching rules belong together?
3. You need the same build for 30 customers with different API addresses. How?
4. Why do you check `nginx -t` before a reload?
5. Your new version is broken. What do you do first?

::: details Show the answers
1. The server looks for a file with this name, and answers 404.
2. `immutable` for one year for `/assets/`, and `no-cache` for `index.html`.
3. With `config.json`, or with the same address for app and API.
4. A mistake would stop all websites of this server.
5. Go back to the last good version. Only then search for the bug.
:::
