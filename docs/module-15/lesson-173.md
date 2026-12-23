# Lesson 173: Automatic checks and releases (CI/CD)

Module 15, Chapter 2. The goal is that a computer checks every change, and publishes it if everything is green.

## What do the letters mean?

- **CI**, continuous integration: every change is built and tested **automatically**.
- **CD**, continuous delivery: every change that passes can be published, or is published automatically.

```text
git push ──► types ──► lint ──► tests ──► build ──► E2E ──► online
              │         │         │         │         │
              └─────────┴── red? Stop, and tell me ───┘
```

You may know Jenkins or GitLab CI from your Java projects. **GitHub Actions** is the same idea, directly in GitHub. "It works on my computer" isn't an argument anymore, because the check runs on a clean Linux computer.

<video controls preload="none" poster="/videos/lesson-173-demo-1.jpg" src="/videos/lesson-173-demo-1.mp4"></video>

## The first workflow

```yaml
# .github/workflows/check.yml
name: Check

on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read

concurrency:
  group: check-${{ github.ref }}
  cancel-in-progress: true

jobs:
  check:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-node@v7
        with:
          node-version: 26
          cache: npm
      - run: npm ci
      - run: npx tsc -b
      - run: npx oxlint
      - run: npx prettier --check .
      - run: npx vitest run
      - run: npm audit --omit=dev --audit-level=high

  e2e:
    needs: check
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-node@v7
        with:
          node-version: 26
          cache: npm
      - run: npm ci
      - run: npx playwright install --with-deps chromium
      - run: npx playwright test
      - uses: actions/upload-artifact@v7
        if: failure()
        with:
          name: playwright-report
          path: |
            playwright-report
            test-results
          retention-days: 7
```

**Line by line:**

1. **`on`**: when does it run? For each pull request, and for each push to `main`.
2. **`permissions: contents: read`**: this workflow may only read. If a bad package runs here, it can't change your repository (Lesson 151).
3. **`concurrency`**: if you push twice quickly, the old run is stopped. This saves time and minutes.
4. **`jobs`** run at the same time, on separate computers. **`needs`** makes `e2e` wait for `check`. If the types are already wrong, the slow browser tests aren't necessary.
5. **`actions/checkout`** gets your code. **`setup-node`** installs Node.js, and `cache: npm` keeps the downloaded packages.
6. **`npm ci`** installs exactly the lockfile.
7. **The order:** fast checks first. The first red step stops the rest.
8. **`if: failure()`**: if an E2E test fails, the report with the trace is saved. You download it and see exactly what happened (Lesson 141).

GitHub sets the variable `CI`. Our Playwright configuration uses it: two retries, and no server that is already running.

The numbers after `@` are versions of the actions, as of December 2026. Dependabot can keep them up to date:

```yaml
# .github/dependabot.yml
version: 2
updates:
  - package-ecosystem: npm
    directory: /
    schedule: { interval: monthly }
    cooldown: { default-days: 7 }
    groups:
      small: { update-types: [minor, patch] }
  - package-ecosystem: github-actions
    directory: /
    schedule: { interval: monthly }
```

`groups` puts all small updates into one pull request. `cooldown` waits seven days before it suggests a new version, like `min-release-age`.

**Safer versions:** a tag such as `v6` can be moved by its owner. For actions that aren't from GitHub itself, write the complete commit instead: `uses: some/action@8f4b7f8...  # v2.1.0`. A commit can't be changed.

## Publishing

**With Netlify or Vercel,** you need nothing more. They watch the repository themselves. But there is a trap: they also publish if your tests are **red**, because they don't know them! So protect `main` with a ruleset (Lesson 172): only green pull requests can be merged. Then only good code reaches `main`.

**On your own server,** a second workflow does the work:

```yaml
# .github/workflows/release.yml
name: Release

on:
  workflow_run:
    workflows: [Check]
    types: [completed]
    branches: [main]

permissions:
  contents: read

concurrency: release

jobs:
  release:
    if: github.event.workflow_run.conclusion == 'success' && github.event.workflow_run.event == 'push'
    runs-on: ubuntu-latest
    environment: production
    timeout-minutes: 10
    env:
      SERVER: deploy@admin.example.com
      TARGET: /var/www/admin/releases/${{ github.event.workflow_run.head_sha }}
      APP_VERSION: ${{ github.event.workflow_run.head_sha }}
    steps:
      - uses: actions/checkout@v6
        with:
          ref: ${{ github.event.workflow_run.head_sha }}
      - uses: actions/setup-node@v7
        with:
          node-version: 26
          cache: npm
      - run: npm ci
      - run: npm run build

      - name: Prepare the SSH key
        run: |
          install -m 700 -d ~/.ssh
          echo "$SSH_KEY" > ~/.ssh/id_ed25519
          chmod 600 ~/.ssh/id_ed25519
          echo "$KNOWN_HOSTS" > ~/.ssh/known_hosts
        env:
          SSH_KEY: ${{ secrets.SSH_KEY }}
          KNOWN_HOSTS: ${{ secrets.KNOWN_HOSTS }}

      - name: Upload, and switch over
        run: |
          ssh "$SERVER" "mkdir -p '$TARGET'"
          scp -r dist/. "$SERVER:$TARGET/"
          ssh "$SERVER" "ln -sfn '$TARGET' /var/www/admin/current"

      - name: Is the new version really online?
        run: curl --fail --silent --retry 5 --retry-delay 3 https://admin.example.com/ | grep -q '<div id="root">'
```

- **`workflow_run`** starts after "Check" has finished, and only if it was green.
- **`head_sha`** is exactly the commit that was checked. In the meantime, somebody could have pushed something new.
- **`APP_VERSION`** is used in the next lesson.
- **`environment: production`**: on GitHub, you can set that a person must confirm the release.
- **`secrets.SSH_KEY`** is entered under **Settings → Secrets and variables → Actions**. It never appears in the log. Use an own user `deploy` on the server that may write only into this folder.
- **`KNOWN_HOSTS`** contains the fingerprint of your server. Without it, `ssh` would have to trust any computer that answers.
- **The last step** checks the result. A release isn't finished when it is uploaded, but when it works.

**Secrets and pull requests:** in a public repository, strangers can open a pull request with their own code. GitHub gives them no secrets for this reason. Don't use the trigger `pull_request_target` to go around that. Several of the attacks from 2026 used exactly this hole.

## Small releases

Which is more dangerous: 50 changes once a month, or 3 changes every day? The large one! If something breaks, you search among 50 changes. So automatic releases aren't only comfortable, they are **safer**.

For changes that aren't finished, use a **feature flag**: the code is online, but switched off.

```tsx
{config.showNewTable ? <NewTable /> : <OldTable />}
```

So you can merge every day, and switch it on when it is ready. Remove the flag afterwards.

## If the check is red

1. Read the **first** red line, not the last one.
2. Try the same command on your computer.
3. Only red on the server? The usual reasons: capital letters in file names, a missing variable, another time zone (the server has UTC), or a file that you forgot to commit.
4. Don't click "Run again" until it is green. Repair flaky tests (Lesson 141).

And one rule for the team: **a red `main` is repaired first**, before everything else. Or go back with `git revert`.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `npm install` in the workflow | `npm ci` |
| All checks take 25 minutes | Fast ones first, and run jobs at the same time |
| A password in the YAML file | `secrets` |
| `permissions` is missing | Always as little as possible |
| The build for the release is made on a laptop | Only the server builds. Otherwise nobody knows what is really online |

## Exercises

**Exercise 1.** In which order do you run: E2E, lint, unit tests, types? Why?

**Exercise 2.** The unit tests are green on your computer, but red on GitHub: `expected '23 Dec' to be '24 Dec'`. What could it be?

**Exercise 3 (practice).** Add `check.yml` to one of your projects. Open a pull request with a mistake on purpose, and look at the red check. Then repair it.

## Solutions

**Exercise 1.** Types and lint (seconds), unit tests, E2E (minutes). The fast ones find most mistakes.

**Exercise 2.** The time zone. The test uses the local time, and the server has UTC. Give the time zone in the code (`timeZone: "UTC"`), or set a fixed time in the test.

**Exercise 3.** You see the red cross in the pull request, and with a ruleset, the button "Merge" is blocked.
