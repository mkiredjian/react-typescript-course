# Lesson 172: Working with Git and GitHub

Module 15, Chapter 2. The goal is a simple workflow for a team, and to know what to do when something goes wrong.

You probably know Git from your Java projects. So this lesson is short on the basics, and longer on the workflow and on rescuing.

## The basics in one picture

```text
Working folder ──git add──► Staging ──git commit──► Local history ──git push──► GitHub
      ▲                                                                            │
      └──────────────────────────────── git pull ──────────────────────────────────┘
```

A new Vite project on GitHub:

```powershell
git init
git add .
git commit -m "Create project"
git branch -M main
git remote add origin https://github.com/you/my-app.git
git push -u origin main
```

Before the first `git add .`, look at `.gitignore`. These things don't belong into Git:

```text
node_modules
dist
*.local
coverage
playwright-report
test-results
e2e/.auth
```

`package-lock.json` **does** belong into Git (Lesson 151).

## The workflow

The simplest one that works for almost every team is **GitHub Flow**:

```text
main   ──●─────────────●──────────────●──►  can always be published
          \           /  \           /
           ●──●──●───●    ●────●────●
           feature/search  fix/logout
```

1. `main` always works.
2. Each change gets its own **branch**.
3. A **pull request** (PR) shows the change. The checks run, and a colleague reads it.
4. After the merge, it is published automatically.

```powershell
git switch main
git pull
git switch -c feature/plan-filter     # new branch

# ... work, and commit often ...
git add -p                            # choose the changes piece by piece
git commit -m "Add filter for the plan"

git push -u origin feature/plan-filter
gh pr create                          # or on the website
```

- **`git switch`** is the new command for changing branches. In older tutorials, it is `git checkout`.
- **`git add -p`** shows each change and asks. You find forgotten `console.log`s before others see them.
- **Keep branches short:** one or two days. A branch that is three weeks old causes conflicts, and nobody likes to read 2,000 lines.

## Good commits

A commit is one thought. The message says what the commit **does**:

| ❌ | ✅ |
| --- | --- |
| `fix` | `Fix wrong page after logout` |
| `changes` | `Add filter for the plan` |
| `WIP, new table, rename, updates` | Three commits |

If the reason isn't obvious, write it below the first line:

```text
Send the user to /logout instead of clearing the session directly

The guard remembered the last page, so the next person landed there.
Closes #42
```

`Closes #42` closes the issue 42 on GitHub automatically after the merge.

Some teams use **Conventional Commits**: `feat: add filter`, `fix: wrong page after logout`. Tools can create a list of changes from it. Use it if your team wants that.

## The pull request

A good description answers three questions:

```md
## What
A filter for the plan in the customer table.

## Why
Sales needs a list of all business customers (#87).

## How to test
1. Open the preview, and log in as carla@example.com
2. Customers → Plan: business
3. Press F5. The filter must stay.
```

Add a picture for each visible change. For the review itself, use the checklist from Lesson 156.

**Three ways to merge:**

| Way | Result | Good for |
| --- | --- | --- |
| Merge commit | All commits and a connection | Large topics |
| **Squash** | One commit for the whole PR | **Most teams.** A clean history |
| Rebase | All commits in a line | Teams with very careful commits |

## Conflicts

Two people have changed the same line. This isn't a mistake. It is normal. Bring your branch up to date:

```powershell
git fetch
git rebase origin/main
```

```text
CONFLICT (content): Merge conflict in tax.ts
```

In the file, you see both versions:

```text
<<<<<<< HEAD
export const TAX = 21;
=======
export const TAX = 20;
>>>>>>> 4d09f29 (Raise tax to 20)
```

**Be careful:** during a `rebase`, `HEAD` (above) is the version from `main`, and **your** change is below. With `git merge`, it is the other way round.

Now decide. Often neither version is right alone. If you don't know why the other line was changed, ask the person. Then:

```powershell
git add tax.ts
git rebase --continue
npm run check                    # does everything still work?
git push --force-with-lease
```

`git rebase --abort` takes you back to the start at any time.

**`--force-with-lease`** is necessary, because a rebase writes the history of your branch again. It is the safe form of `--force`: it stops if somebody else has pushed something in the meantime. Never do this on `main`.

A conflict in `package-lock.json` isn't solved by hand: take one version, run `npm install`, and add the file.

## Rescuing

| Situation | Command |
| --- | --- |
| Throw away the changes in a file | `git restore file.ts` |
| Take a file back from staging | `git restore --staged file.ts` |
| Correct the last message (not pushed yet) | `git commit --amend` |
| Undo the last commit, but keep the changes | `git reset --soft HEAD~1` |
| Undo a commit that is already on `main` | `git revert <commit>` |
| Put something aside for a moment | `git stash`, later `git stash pop` |
| "I have deleted everything!" | `git reflog` |

- **`revert`** creates a **new** commit that does the opposite. The history stays honest, and nobody else has problems. So use this for everything that others already have.
- **`reflog`** is the safety net. Git remembers where you were in the last weeks, even after a wrong `reset`:

```text
468b04f HEAD@{0}: reset: moving to HEAD~1
4b44567 HEAD@{1}: revert: Revert "oops"
468b04f HEAD@{2}: commit: oops
```

With `git switch -c rescue 4b44567`, the lost state is back. Only what was **never** committed is really lost. So: commit often.

**A password was committed?** `revert` doesn't help, because it stays in the history. Make the password invalid at once (Lesson 149).

## Protecting `main`

On GitHub: **Settings → Rules → Rulesets**, for the branch `main`:

- Require a pull request before merging.
- Require status checks to pass (the next lesson creates them).
- Block force pushes.

Then nobody can break `main` by accident, not even you. For private repositories, some of these rules depend on the plan.

## Common mistakes

| Mistake | Better |
| --- | --- |
| Working on `main` directly | Always a branch, also alone. You get previews and checks |
| `git push --force` | `--force-with-lease`, and only on your own branch |
| A PR with 60 files | Several small ones. Moving and changing separately (Lesson 162) |
| `git add .` without looking | `git status` before, or `git add -p` |
| Line endings: each file is "changed" on Windows | `.gitattributes` with `* text=auto eol=lf` |

## Exercises

**Exercise 1.** You have made three commits on `main` by mistake, but you haven't pushed them. How do you move them to a branch?

**Exercise 2.** When do you use `reset`, and when `revert`?

**Exercise 3 (practice).** Create an empty practice repository. Cause a conflict with two branches, and solve it with `rebase`. Then "destroy" a commit with `git reset --hard HEAD~1`, and bring it back with `reflog`.

## Solutions

**Exercise 1.** `git switch -c feature/x` creates a branch with the three commits. Then `git switch main` and `git reset --hard origin/main`.

**Exercise 2.** `reset` only for commits that nobody else has. `revert` for everything that is already on GitHub.

**Exercise 3.** The practice is the solution. If you have done it once without stress, you stay calm when it really happens.
