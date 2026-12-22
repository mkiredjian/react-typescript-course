# Lesson 28: Events

Module 2, Chapter 5. The goal is to react to what the user does. This lesson also reviews Chapter 5 and completes Module 2.

## What is an event?

An **event** is something that happens in the browser: a click, a key press, a changed input field, a submitted form.

You give the browser a function and say: "Call this when it happens." The function is called an **event handler** or **listener**.

## A simple example

Save this as `events.html` and open it with a double-click:

```html
<!DOCTYPE html>
<html lang="en">
  <body>
    <button id="hello">Say hello</button>
    <p id="output"></p>

    <script>
      const button = document.getElementById("hello");
      const output = document.getElementById("output");

      button.addEventListener("click", () => {
        output.textContent = "Hello!";
      });
    </script>
  </body>
</html>
```

After a click, the page shows `Hello!`.

`addEventListener("click", handler)` needs two things: the name of the event, and a function. We pass the function without calling it, as Lesson 15 explained.

## The event object

The browser gives your handler an object with details:

```js
input.addEventListener("input", (event) => {
  console.log(event.target.value);
});
```

| Property | Meaning |
| --- | --- |
| `event.target` | The element where the event started |
| `event.target.value` | The text in an input field. It is **always text**. |
| `event.key` | The pressed key, for keyboard events |
| `event.type` | The name of the event, such as `"click"` |

## Common events

| Event | When it happens |
| --- | --- |
| `click` | A click, or Enter/Space on a button |
| `input` | The text in a field changes, on every key press |
| `change` | A field has changed and the user leaves it, or a checkbox is clicked |
| `submit` | A form is sent |
| `keydown` | A key is pressed |
| `focus` / `blur` | A field becomes active / is left |

## Forms and `preventDefault`

By default, the browser **reloads the page** when a form is sent. In a single-page application, this would delete all your state. `preventDefault()` stops it:

```html
<!DOCTYPE html>
<html lang="en">
  <body>
    <form id="form">
      <label>
        Your name
        <input id="name" />
      </label>
      <button type="submit">Send</button>
    </form>
    <p id="output"></p>

    <script>
      const form = document.getElementById("form");
      const nameInput = document.getElementById("name");
      const output = document.getElementById("output");

      form.addEventListener("submit", (event) => {
        event.preventDefault();

        const name = nameInput.value.trim();
        output.textContent = name === "" ? "Please enter your name" : `Hello, ${name}!`;
      });
    </script>
  </body>
</html>
```

**Line by line:**

1. We listen for `submit` on the **form**, not for `click` on the button. This way, pressing Enter in the field also works.
2. `event.preventDefault()` stops the reload.
3. We read the text, remove extra spaces, and check whether it is empty.
4. `<label>` connects the text to the field, which helps people who use screen readers.

`textContent` always shows the value as plain text. Don't use `innerHTML` with text from users, because it could run harmful code. Module 13 explains this attack, called XSS.

## Bubbling

An event starts at the inner element and then travels up through its parents. This is called **bubbling**, like an air bubble rising in water.

```text
click on <button>
    ↑  then <div class="card">
    ↑  then <body>
```

So if both a card and the button inside it have a click handler, one click on the button runs **both**. `event.stopPropagation()` stops the event from travelling further. Use it rarely, because it can surprise other code.

## How React is different

| | Plain JavaScript | React |
| --- | --- | --- |
| Connect | `button.addEventListener("click", save)` | `<button onClick={save}>` |
| Names | `click`, `input` | `onClick`, `onChange` |
| Find the element first | Yes | No |
| Clean up | You do it | React does it |

```tsx
// src/NameForm.tsx
import { useState } from "react";

function NameForm() {
  const [name, setName] = useState("");

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        console.log(name);
      }}
    >
      <label>
        Your name
        <input value={name} onChange={(event) => setName(event.target.value)} />
      </label>
      <button type="submit">Send</button>
    </form>
  );
}

export default NameForm;
```

**One surprise:** `onChange` in React runs on **every key press**, like the browser's `input` event, not like its `change` event.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| The page reloads after sending a form | Call `event.preventDefault()` |
| `addEventListener("click", save())` | Pass `save` without parentheses |
| `event.target.value + 1` gives `"51"` | The value is text. Use `Number(...)`. |
| A `<div>` with a click handler used as a button | Use a real `<button>`, which also works with the keyboard |

## Exercises

**Exercise 1.** Why is `submit` on the form better than `click` on the button?

**Exercise 2 (coding).** Create a page with a text field that shows the number of typed characters while the user types.

**Exercise 3.** A card opens a details page when clicked. Inside it is a "Delete" button. Clicking "Delete" also opens the details page. Why?

## Solutions

**Exercise 1.** It also works when the user presses Enter, and the browser's own field checks run first.

**Exercise 2**

```html
<!DOCTYPE html>
<html lang="en">
  <body>
    <label>Message <input id="message" /></label>
    <p id="count">0 characters</p>

    <script>
      const input = document.getElementById("message");
      const count = document.getElementById("count");

      input.addEventListener("input", (event) => {
        count.textContent = `${event.target.value.length} characters`;
      });
    </script>
  </body>
</html>
```

If you use `change` instead of `input`, the number updates only when the user leaves the field.

**Exercise 3.** The click bubbles from the button up to the card. Call `event.stopPropagation()` in the delete handler. An even better design doesn't put a button inside a clickable card at all.

## Chapter 5 review

**Key takeaways**

- Each file is a module. Only exported code is visible to other files.
- A promise is a result that arrives later. `await` gives you its value.
- `fetch` doesn't fail for 404 or 500, so check `response.ok`.
- `preventDefault()` stops the page from reloading when a form is sent.

**Terminology**

| Term | Meaning |
| --- | --- |
| Module | A file with `import` and `export` |
| Asynchronous | Work that finishes later |
| Promise | An object for a future result |
| JSON | The text format for data |
| REST API | A server with URLs for reading and changing data |
| Event bubbling | An event travelling up through parent elements |

**Knowledge assessment**

1. What does an `async` function always return?
2. When does `fetch` jump to `catch`?
3. What is the difference between `import Price` and `import { Price }`?
4. What type is `event.target.value` for `<input type="number">`?

::: details Show the answers
1. A promise.
2. When no usable answer arrives, for example without a connection. Not for status 404 or 500.
3. The first imports the default export. The second imports a named export.
4. Text. Convert it with `Number(...)`.
:::

## Mini-project: product list

This exercise joins the most important ideas from Module 2. Create `shop.js`:

1. Start with a list of products.
2. Write pure functions to add a product, change a price and remove a product.
3. Write a search function that ignores capital letters.
4. Print the total price.

Try it yourself first.

::: details Show the solution
```js
const products = [
  { id: 1, name: "Laptop", price: 900 },
  { id: 2, name: "Mouse", price: 20 },
];

const addProduct = (list, product) => [...list, product];

const changePrice = (list, id, price) =>
  list.map((product) => (product.id === id ? { ...product, price } : product));

const removeProduct = (list, id) => list.filter((product) => product.id !== id);

const search = (list, text) =>
  list.filter(({ name }) => name.toLowerCase().includes(text.toLowerCase()));

const getTotal = (list) => list.reduce((sum, { price }) => sum + price, 0);

let current = addProduct(products, { id: 3, name: "Desk", price: 300 });
current = changePrice(current, 1, 850);
current = removeProduct(current, 2);

console.log(current.map(({ name }) => name).join(", "));
console.log(search(current, "LAP")[0]?.name ?? "Nothing found");
console.log(getTotal(current));
console.log(products.length);
```

Expected output:

```text
Laptop, Desk
Laptop
1150
2
```

The last line proves that the original list never changed. In Module 4, these same functions will update React state.
:::

## Module 2 is complete

You now know the JavaScript that React depends on. Module 3 adds types to everything you have learned here.
