# Lesson 151: Safe dependencies

Module 13, Chapter 1. The goal is to use foreign packages without giving away your computer. This lesson also reviews Chapter 1.

## You install more than you think

`npm install react` looks like one package. But packages need other packages. Count them in your own project:

```powershell
npm ls --all --parseable | Measure-Object -Line
```

In a normal React project, there are several hundred. Each of them was written by somebody, and each of them runs on your computer or in your page.

If you know Maven, there is an important difference: an npm package can bring **scripts that run during the installation** (`postinstall`). So a bad package doesn't have to wait until you use it.

## Two real attacks from 2026

Both hit packages from this course.

**axios, 31 March.** Attackers took over the account of the main developer and released two bad versions, 1.14.1 and 0.30.4. A hidden extra package used its `postinstall` script to load a program that lets others control the computer. It took npm about three hours to remove them. ([Analysis by Snyk](https://snyk.io/blog/axios-npm-package-compromised-supply-chain-attack-delivers-cross-platform/))

**TanStack, 11 May.** This time, it was the packages around TanStack Router and Start, 42 in total. **TanStack Query was not one of them.** The program searched the computer for keys: npm, GitHub, SSH, cloud services. Again, the bad versions were online for only a few hours. ([Report by TanStack](https://tanstack.com/blog/npm-supply-chain-compromise-postmortem))

What do we learn from this?

1. These are famous, good projects. "Many people use it" doesn't protect you.
2. The attack happened **during the installation**.
3. It was discovered within **hours**. So whoever waited a few days was not affected.

The versions in this course are newer than these attacks, and they are clean.

## Protection in four lines

Create a file `.npmrc` in your project:

```ini
# .npmrc
min-release-age=7
save-exact=true
ignore-scripts=true
audit-level=high
```

| Line | Effect |
| --- | --- |
| `min-release-age=7` | Installs only versions that are at least 7 days old. This would have stopped both attacks |
| `save-exact=true` | Writes `"axios": "1.22.0"` instead of `"^1.22.0"` |
| `ignore-scripts=true` | Installation scripts of packages don't run |
| `audit-level=high` | `npm audit` fails only for serious problems |

`min-release-age` exists since npm 11.10. With an older version, the line has no effect. Check yours with `npm -v`, and update with `npm install -g npm@latest`.

If the newest version is too young, npm takes an older one that fits. If you ask for exactly this version, you see a message that sounds wrong, but isn't:

```text
npm error notarget No matching version found for oxlint@1.99.0 with a date before 12/16/2026
npm error notarget In most cases you or one of your dependencies are requesting a package
version that doesn't exist.
```

**What about an urgent security update?** For that one case, you can go around the rule: `npm install axios@1.22.1 --min-release-age=0`. Look at the reason first.

### npm 12: scripts are blocked by default

Since npm 12, installation scripts of dependencies don't run unless you allow them. After an installation, npm lists what it has skipped. You decide for each package:

```powershell
npm approve-scripts --allow-scripts-pending   # only shows the list
npm approve-scripts esbuild                   # allows this version of this package
```

The permission is written into `package.json` under `allowScripts`, so that it counts for the whole team. With npm 12, leave out `ignore-scripts=true`, because it would switch off your permissions too.

Some packages really need such a script, for example to load a program for Windows. If something doesn't work after the installation, look here first.

## The lockfile

`package.json` says what you **want**. `package-lock.json` says what you **got**, with the exact version and a checksum of each package.

| Command | Use |
| --- | --- |
| `npm install` | On your computer, if you add or update something |
| `npm ci` | On servers: installs exactly the lockfile, or fails |

Always commit the lockfile. A server that uses `npm install` could install something newer than what you have tested.

## Before you install a package

Two minutes are enough. Ask:

1. **Do I need it?** For `isEven` or a date in the form `23.12.2026`, you need no package. `Intl.DateTimeFormat` can do that.
2. **Is the name right?** `react-dom` or `raect-dom`? Attackers publish packages with typing mistakes. Copy the name from the official documentation, not from a forum, and not from the answer of an AI without a check. AI tools sometimes invent names, and attackers register them.
3. **Is it alive?** Look at the last version, the open issues, and how many people maintain it.
4. **What does it bring along?**

```powershell
npm view zod                          # version, size, dependencies
npm view zod time.modified            # the last change
npm install zod --dry-run             # what would be installed?
```

## `npm audit`, and how to read it

```powershell
npm audit
npm audit --omit=dev
```

It compares your packages with a list of known holes. Not every line is an emergency. Ask:

- **Does it run at the customer?** A problem in Vite or in a test tool often concerns only your computer. `--omit=dev` shows only what is in the app.
- **Do we use this function at all?**
- **Is there a new version?** `npm audit fix` installs only compatible ones. Avoid `--force`, because it also installs large jumps, and your app can break.

No message doesn't mean "safe". `npm audit` knows only what has been **reported**. In the first hours of the axios attack, it found nothing.

## Stay up to date, but calmly

Old packages are a risk too: known holes are waiting there. A good rhythm:

- **Once a month:** `npm outdated`, update, run all tests.
- **Automatically:** Dependabot or Renovate create a pull request for each update. Both can wait some days for new versions.
- **Immediately:** only for a serious hole that concerns you.

Here the tests from Module 12 pay off. Without tests, nobody dares to update, and after two years, nobody can anymore.

## Scripts from other servers

```html
<script src="https://cdn.example.com/chart.js"></script>
```

This script can change every day, without your knowledge. Install packages with npm instead, so that they are in your own build. If it must be a foreign server, use `integrity`. The browser then runs the file only if its content is exactly the expected one:

```html
<script
  src="https://cdn.example.com/chart-4.1.0.js"
  integrity="sha384-..."
  crossorigin="anonymous"
></script>
```

And think of tracking scripts, chat windows and advertising: each of them has **full access** to your page. Don't put them on pages for login and payment.

## If it has happened

If a bad version was installed on your computer, deleting `node_modules` isn't enough. Treat the computer as attacked: change all passwords, tokens and SSH keys that were on it, from **another** computer. In a company, tell the security team immediately. A quick report is never embarrassing, but a late one is.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `npm install` on the build server | `npm ci` |
| `npm audit fix --force` before the weekend | Read, update one by one, test |
| The lockfile is in `.gitignore` | Commit it |
| `npx some-tool` from a forum | `npx` downloads and runs it at once. Check the name |
| "We never update, so nothing can happen" | Known holes stay open |

## Exercises

**Exercise 1.** Look at your own project: how many packages are installed, and how many of them are really for the app (`--omit=dev`)?

**Exercise 2.** You need a function that waits 500 ms before a search. A colleague suggests a package with 40 dependencies. What do you do?

**Exercise 3.** A new version of a package was published an hour ago. It fixes a hole that is already being used against apps like yours. `min-release-age` blocks it. How do you decide?

## Solutions

**Exercise 1.** In most React projects, the larger part is only for development. For the ticket shop, for example, React, React Router, TanStack Query and Zod go to the customer.

**Exercise 2.** Write it yourself. `useDebouncedValue` has 10 lines (Lesson 70).

**Exercise 3.** Is the warning from an official source, for example the GitHub page of the project? Does the hole really concern your app? If yes, install exactly this version with `--min-release-age=0`, look at the changes, and run the tests. The rule is a protection against carelessness, not against a careful decision.

## Chapter 1 review

**Key takeaways**

- Everything in the browser belongs to the user. Only the server protects.
- React shows text as text. Be careful with `dangerouslySetInnerHTML` and with foreign addresses.
- Login data belongs into `HttpOnly` cookies. But preventing XSS comes first.
- `VITE_` means public.
- Check data at every border, and encode it where you use it.
- Wait some days before you install a new version, and don't let packages run scripts.

**Terminology**

| Term | Meaning |
| --- | --- |
| XSS | Foreign JavaScript runs in your page |
| CSRF | A foreign page uses the cookies of your user |
| CSP | A header that says which code may run |
| BFF | A small server that belongs to one frontend |
| Supply chain attack | An attack through a package that you use |
| Path traversal | `..` leads to a different address |

**Knowledge assessment**

1. Why isn't a hidden button a protection?
2. Which HTML does DOMPurify remove with our settings: `<b>`, `<img>`, `<a href>`, `onclick`?
3. Can XSS do harm if the session is in an `HttpOnly` cookie?
4. Where do you put the key of a paid weather service?
5. What does `min-release-age` do, and what doesn't it do?
6. Why doesn't input validation prevent XSS?

::: details Show the answers
1. The user can send the request without the button.
2. `<img>` and `onclick`. `<b>` and `<a href>` stay.
3. Yes. It can't steal the cookie, but it can send requests from the open page.
4. On the server or in a serverless function. The app asks this one.
5. It ignores versions that are too new, so that others find the attacks first. It doesn't find holes, and it doesn't help against an attack that stays hidden for months.
6. Real names and texts can contain special characters. The protection is to show them as text.
:::
