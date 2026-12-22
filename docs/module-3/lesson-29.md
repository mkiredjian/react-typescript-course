# Lesson 29: Inference and basic types

Module 3, Chapter 1. The goal is to set up a practice folder and to know when to write a type yourself.

## Prepare your practice folder

Run these commands once:

```powershell
mkdir C:\dev\ts-practice
cd C:\dev\ts-practice
npm init -y
npm pkg set type=module
npm install --save-dev typescript
code .
```

- `npm init -y` creates a `package.json` with default answers.
- `npm pkg set type=module` turns on modern `import` and `export`.

Now create `tsconfig.json`, the settings file for TypeScript:

```json
{
  "compilerOptions": {
    "target": "es2023",
    "lib": ["es2023", "dom"],
    "module": "nodenext",
    "moduleDetection": "force",
    "allowImportingTsExtensions": true,
    "erasableSyntaxOnly": true,
    "strict": true,
    "noEmit": true
  }
}
```

| Setting | Meaning |
| --- | --- |
| `target` | The JavaScript version we write for |
| `lib` | Which built-in features exist, such as `console` and `fetch` |
| `moduleDetection` | Every file is separate, so two files can use the same names |
| `erasableSyntaxOnly` | Allow only TypeScript syntax that can simply be removed. New Vite projects use this too. |
| `strict` | Turn on all important checks. **Never switch this off.** |
| `noEmit` | Only check, and don't create JavaScript files |

**Two commands for all of Module 3:**

| Command | What it does |
| --- | --- |
| `npx tsc` | Checks the types. No output means no errors. |
| `node test.ts` | Runs the file. Modern Node.js removes the types itself. |

Remember that Node.js **doesn't check** the types. Use both commands, or watch the red lines in VS Code.

## The three basic types

```ts
const productName: string = "Laptop";
const price: number = 899.5;
const inStock: boolean = true;

console.log(productName, price, inStock);
```

Expected output:

```text
Laptop 899.5 true
```

The type comes after the name, with a colon. This is called a **type annotation**. Write the types in small letters.

A wrong value is reported:

```ts
const price: number = "899";
```

TypeScript reports:

```text
error TS2322: Type 'string' is not assignable to type 'number'.
```

## Type inference: TypeScript works it out

You rarely need those annotations. TypeScript looks at the value:

```ts
let quantity = 5;
quantity = "six";
```

TypeScript reports:

```text
error TS2322: Type 'string' is not assignable to type 'number'.
```

We never wrote `number`, but TypeScript understood it from `5`. In VS Code, hold the mouse over `quantity` to see the type.

It also follows calculations:

```ts
const price = 20;
const quantity = 3;
const total = price * quantity;
const label = `Total: ${total}`;

console.log(label.toUpperCase());
```

Expected output:

```text
TOTAL: 60
```

`total` is a `number` and `label` is a `string`, without a single annotation. This is similar to `var` in modern Java.

## When should you write the type?

| Situation | Write it? | Why |
| --- | --- | --- |
| `const name = "Anna"` | No | It is obvious |
| Function parameters | **Yes** | TypeScript can't guess what callers will send |
| Objects from an API | **Yes** | The data arrives later |
| An empty array, `[]` | **Yes** | There is nothing to look at |
| A variable without a value | **Yes** | The same reason |

If you forget the type of a parameter, TypeScript tells you:

```ts
function double(n) {
  return n * 2;
}
```

TypeScript reports:

```text
error TS7006: Parameter 'n' implicitly has an 'any' type.
```

`any` means "no checking". Lesson 35 explains why it is dangerous.

## `let` and `const` are inferred differently

```ts
let status = "loading";
const mode = "dark";
```

- `status` has the type `string`, because it can change later.
- `mode` has the type `"dark"`, because it can never be anything else. This is a **literal type**, and Lesson 33 shows how useful it is.

## How you will use this in React

```tsx
const [count, setCount] = useState(0);
const [users, setUsers] = useState<User[]>([]);
```

- In the first line, TypeScript infers `number` from `0`.
- In the second line, the array is empty, so we must say what it will contain. The part in `< >` is a generic, which Lesson 39 explains.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Writing a type on every variable | Trust inference for simple values |
| `const name: String` | Use `string` in small letters |
| Turning off `strict` to have fewer errors | You lose the most useful checks, such as those for `null` |

## Exercises

**Exercise 1.** Which types does TypeScript infer?

```ts
let age = 30;
let isAdmin = false;
const city = "Yerevan";
const half = age / 2;
```

**Exercise 2 (coding).** Add only the necessary types:

```js
function createLabel(name, price) {
  const formatted = price.toFixed(2);
  return `${name}: $${formatted}`;
}
```

**Exercise 3.** Why does `node test.ts` run a file even when `npx tsc` reports errors?

## Solutions

**Exercise 1.** `number`, `boolean`, `"Yerevan"` and `number`.

**Exercise 2**

```ts
function createLabel(name: string, price: number) {
  const formatted = price.toFixed(2);
  return `${name}: $${formatted}`;
}

console.log(createLabel("Mouse", 20));
```

Expected output:

```text
Mouse: $20.00
```

Only the parameters need types. TypeScript infers `formatted` and the return value.

**Exercise 3.** Node.js removes the types without checking them, just like Vite. Only `tsc` and your editor check them.
