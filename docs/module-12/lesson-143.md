# Lesson 143: Oxlint, ESLint and Prettier

Module 12, Chapter 4. The goal is to let tools find careless mistakes, so that people can discuss the important things.

## Who finds what?

| Tool | Question | Example |
| --- | --- | --- |
| TypeScript | Do the types fit? | A text instead of a number |
| **Linter** | Is this code suspicious? | A dependency is missing in `useEffect` |
| **Formatter** | Does it look the same everywhere? | 2 or 4 spaces |
| Tests | Does it do the right thing? | The discount is wrong |

If you know SonarQube or Checkstyle from Java: the linter does the same job.

## Oxlint or ESLint?

| | Oxlint | ESLint |
| --- | --- | --- |
| Age | New | More than 10 years old, the standard in most companies |
| Written in | Rust, very fast | JavaScript |
| Rules | Hundreds are built in, also for React | Thousands, through packages |
| In new Vite projects | Yes | It was the default for a long time |

A new project from Vite contains Oxlint. The names of the rules are almost the same, so your knowledge works in both.

**At the moment, there is a second reason.** The package `typescript-eslint`, which ESLint needs for TypeScript, officially supports only TypeScript below 6.1. In a project with TypeScript 7, `npm install` stops with an error (as of December 2026, `typescript-eslint` 8.77). So we use Oxlint, and you will see a configuration for ESLint below, for projects at work.

## A useful configuration

```powershell
npm install --save-dev oxlint oxlint-tsgolint
```

```json
// .oxlintrc.json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc", "jsx-a11y", "vitest"],
  "options": { "typeAware": true },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/exhaustive-deps": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }],
    "typescript/no-floating-promises": "error",
    "typescript/no-explicit-any": "error",
    "eqeqeq": "error",
    "no-console": ["warn", { "allow": ["warn", "error"] }],
    "vitest/require-mock-type-parameters": "off"
  }
}
```

- **`plugins`** are groups of rules. `jsx-a11y` is for accessibility, `vitest` for tests.
- **`typeAware`** lets the linter use the types. The package `oxlint-tsgolint` is needed for this. Only then can it see that a function returns a promise.
- **`"error"`** makes the command fail. **`"warn"`** only informs. **`"off"`** turns a rule off.

The most important rules for React:

| Rule | Finds |
| --- | --- |
| `react/rules-of-hooks` | A hook inside `if` or a loop |
| `react/exhaustive-deps` | Missing dependencies |
| `react/jsx-key` | A missing `key` |
| `typescript/no-floating-promises` | A forgotten `await` |
| `jsx-a11y/alt-text` | An image without `alt` |
| `eqeqeq` | `==` instead of `===` |

## See it at work

How many mistakes do you find?

```tsx
export function Search({ text }: { text: string }) {
  const [results, setResults] = useState<string[]>([]);

  useEffect(() => {
    search(text).then(setResults);
  }, []);

  return (
    <ul>
      {results.map((result) => (
        <li onClick={() => navigator.clipboard.writeText(result)}>{result}</li>
      ))}
      <img src="/logo.svg" />
    </ul>
  );
}
```

`npx oxlint src/Search.tsx` says (shortened):

```text
12:12: error react-hooks(exhaustive-deps): React Hook useEffect has a missing dependency: 'text'
12:5:  error typescript(no-floating-promises): Promises must be awaited, add void operator to ignore.
17:16: warning react(jsx-key): Missing "key" prop for element in iterator.
18:9:  warning jsx-a11y(click-events-have-key-events): Enforce a clickable non-interactive element
       has at least one keyboard event listener.
20:7:  warning jsx-a11y(alt-text): Missing `alt` attribute.
```

TypeScript finds **nothing** here. All types are right. Each message is a real problem:

1. If `text` changes, the old results stay.
2. If the request fails, nobody notices it.
3. React can't recognize the lines.
4. The `<li>` doesn't work with the keyboard. Put a `<button>` into it.
5. A screen reader reads the name of the file.

There is even a sixth problem that no tool has found: a fast user can get the results of an **older** search (Lesson 61). Tools don't replace thinking.

## Exceptions

Sometimes, the rule is wrong for your case. Turn it off for one line, and write the reason:

```tsx
// oxlint-disable-next-line react/only-export-components -- the hook belongs to its provider
export function useFavorites() {
```

Be careful with `exhaustive-deps`. In almost every case, the rule is right and the effect is wrong (Lesson 62).

## The same for ESLint

For a project with TypeScript 6.0 or older:

```powershell
npm install --save-dev eslint @eslint/js typescript-eslint eslint-plugin-react-hooks
```

```js
// eslint.config.js
import js from "@eslint/js";
import reactHooks from "eslint-plugin-react-hooks";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig([
  globalIgnores(["dist"]),
  {
    files: ["**/*.{ts,tsx}"],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
    ],
    rules: { eqeqeq: "error" },
  },
]);
```

With this configuration, `npx eslint .` finds only the missing dependency in the example above. For the other messages, you need more packages, such as `eslint-plugin-jsx-a11y`, and rules with type information.

In older projects, you find a file `.eslintrc.json`. This is the old format. Current versions of ESLint use only `eslint.config.js`.

## Prettier

Prettier writes your code again, always in the same style. There is almost nothing to configure, on purpose. Discussions about spaces are over.

```powershell
npm install --save-dev prettier
```

```json
// .prettierrc
{ "printWidth": 100 }
```

```text
// .prettierignore
dist
playwright-report
test-results
```

| Command | Effect |
| --- | --- |
| `npx prettier --write .` | Formats all files |
| `npx prettier --check .` | Only checks, and fails if something is different |

In VS Code, turn on "Format On Save" (Lesson 5). Then you never think about it again.

**Tip for an existing project:** format everything once in a commit of its own. Otherwise, each review is full of changes in spaces.

## One command for everything

```json
"scripts": {
  "dev": "vite",
  "build": "tsc -b && vite build",
  "lint": "oxlint",
  "format": "prettier --write .",
  "test": "vitest",
  "test:run": "vitest run",
  "test:e2e": "playwright test",
  "check": "tsc -b && oxlint && prettier --check . && vitest run"
}
```

Before you push, run `npm run check`. The order is important: the fastest checks come first.

Better still, the computer does it. **Husky** runs a command before each Git commit, and **lint-staged** limits it to the changed files:

```powershell
npm install --save-dev husky lint-staged
npx husky init
```

`husky init` creates the file `.husky/pre-commit`. Replace its content with:

```text
npx lint-staged
```

And in `package.json`:

```json
"lint-staged": {
  "*.{ts,tsx}": ["oxlint --fix", "prettier --write"],
  "*.{css,json,md}": "prettier --write"
}
```

Keep this hook fast. If a commit takes a minute, everybody uses `git commit --no-verify`. The complete check belongs on a server (Module 15).

## Did it help here?

I ran this configuration over the ticket shop of this module. It found a real weakness in a test: `act(() => vi.advanceTimersByTime(1000))` returns a value, so React can think that it is asynchronous. With braces, it is clear:

```ts
act(() => {
  vi.advanceTimersByTime(1000);
});
```

The lessons already contain the corrected version.

## Common mistakes

| Mistake | Better |
| --- | --- |
| 200 warnings that nobody reads | Repair them, or turn the rule off. Zero is the only useful number |
| All rules at once in an old project | Begin with a few, as `"error"` |
| The linter also checks the format | Leave that to Prettier |
| `oxlint --fix-dangerously` without looking | This can change what the code does. Check it with Git |

## Exercises

**Exercise 1.** Which tool finds it: TypeScript, linter, formatter or test?

- a) `if (count == "5")` with `count: string`
- b) `await` is missing before `user.click(...)`
- c) VAT is calculated twice
- d) A line has 180 characters

**Exercise 2.** A colleague writes this. What do you say?

```tsx
useEffect(() => {
  loadUser(userId);
  // oxlint-disable-next-line react/exhaustive-deps
}, []);
```

**Exercise 3 (practice).** Add the configuration to one of your projects and run `npx oxlint`. Repair the first five messages.

## Solutions

**Exercise 1.** a) Linter (`eqeqeq`). TypeScript is satisfied, because both are texts. b) Linter with type information (`no-floating-promises`). c) Test. d) Formatter.

**Exercise 2.** If `userId` changes, the page keeps showing the old user. The rule is right: `[userId]` belongs into the list. And loading data is better done with TanStack Query (Lesson 96).
