# Lesson 27: The Fetch API

Module 2, Chapter 5. The goal is to load data from a server and send data to it.

## What is an API?

An **API** is a way for programs to talk to each other. In web development, we usually mean a **REST API**: a server with addresses (URLs) that send and receive data.

- **Request:** what your app asks.
- **Response:** what the server answers.
- **JSON:** the text format used for the data. It looks almost like a JavaScript object.

`fetch` is the built-in function for sending requests. It works in browsers and in Node.js.

We practice with [JSONPlaceholder](https://jsonplaceholder.typicode.com), a free test server.

## Loading data

```js
const response = await fetch("https://jsonplaceholder.typicode.com/users/1");
const user = await response.json();

console.log(user.name);
```

Expected output:

```text
Leanne Graham
```

**Why two times `await`?**

1. The first `await` waits until the server starts to answer. You know the status, but the content may still be on its way.
2. `response.json()` reads the content and turns the JSON text into an object. This also takes time.

## Status codes

| Code | Meaning |
| --- | --- |
| 200–299 | Success |
| 400 | Your request is wrong |
| 401 | You are not logged in |
| 403 | You are not allowed |
| 404 | Not found |
| 500–599 | The server has a problem |

## The most important rule: check `response.ok`

**`fetch` doesn't fail when the server answers with 404 or 500.** It fails only when no usable answer arrives, for example without an internet connection.

```js
const response = await fetch("https://jsonplaceholder.typicode.com/users/999");

console.log(response.ok);
console.log(response.status);
```

Expected output:

```text
false
404
```

There was no error, although the user doesn't exist. So check it yourself:

```js
async function getUser(id) {
  const response = await fetch(
    `https://jsonplaceholder.typicode.com/users/${id}`,
  );

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  return response.json();
}

try {
  const user = await getUser(999);
  console.log(user.name);
} catch (error) {
  console.log(error.message);
}
```

Expected output:

```text
Request failed with status 404
```

`response.ok` is `true` for the codes 200–299. We turn every other answer into a real error, so `catch` handles all problems in one place.

## Sending data

```js
const response = await fetch("https://jsonplaceholder.typicode.com/posts", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ title: "My first post", userId: 1 }),
});

const created = await response.json();

console.log(response.status);
console.log(created.title);
```

Expected output:

```text
201
My first post
```

| Part | Meaning |
| --- | --- |
| `method: "POST"` | We want to create something. Without this line, `fetch` uses `GET`. |
| `headers` | Extra information. Here: "I am sending JSON." |
| `JSON.stringify(...)` | Turns the object into text, because only text can travel |

The status 201 means "created". This test server only pretends to save the data.

| Method | Used for |
| --- | --- |
| `GET` | Read |
| `POST` | Create |
| `PUT` | Replace completely |
| `PATCH` | Change a part |
| `DELETE` | Remove |

## JSON and objects

```js
const product = { name: "Mouse", price: 20, note: undefined };
const text = JSON.stringify(product);

console.log(text);
console.log(typeof text);
console.log(JSON.parse(text).price);
```

Expected output:

```text
{"name":"Mouse","price":20}
string
20
```

`undefined` disappears, because JSON doesn't have it. Dates become text, so you must convert them back yourself.

## Building URLs safely

Search text can contain spaces and special characters. Let `URLSearchParams` handle them:

```js
const params = new URLSearchParams({ search: "red & blue", page: 2 });

console.log(`/products?${params}`);
```

Expected output:

```text
/products?search=red+%26+blue&page=2
```

Without this, the `&` in the search text would look like the start of a new parameter.

## How you will use this in React

- Put request functions such as `getUser` in their own files, **outside** the components.
- Components call them and show the loading, error and success states.
- Module 8 adds typed responses, cancelling requests, login tokens and TanStack Query.

**What is a CORS error?** Browsers block JavaScript from reading answers of another website, unless that server allows it. You can't fix this in React; the server must send the right headers. In Spring Boot, for example, you configure it with `@CrossOrigin` or a global CORS setting.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Not checking `response.ok` | A 404 looks like a success |
| Forgetting `await` before `response.json()` | You get a promise |
| Sending an object as `body` | Use `JSON.stringify` |
| Reading the body twice | You can call `response.json()` only once. Store the result. |

## Exercises

**Exercise 1.** The server answers with status 500. Does `fetch` jump to `catch`?

**Exercise 2 (coding).** Load `https://jsonplaceholder.typicode.com/todos/1` and print its title. Print a clear message if something fails.

**Exercise 3 (coding).** Write `getJson(url)`, which checks the status and returns the data. Then rewrite `getUser` with it.

## Solutions

**Exercise 1.** No. An answer arrived, so `fetch` succeeded. You must check `response.ok`.

**Exercise 2**

```js
try {
  const response = await fetch("https://jsonplaceholder.typicode.com/todos/1");
  if (!response.ok) throw new Error(`Status ${response.status}`);

  const todo = await response.json();
  console.log(todo.title);
} catch (error) {
  console.log(`Could not load the task. ${error.message}`);
}
```

Expected output:

```text
delectus aut autem
```

The title is meaningless Latin text from the test server.

**Exercise 3**

```js
async function getJson(url) {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  return response.json();
}

const getUser = (id) =>
  getJson(`https://jsonplaceholder.typicode.com/users/${id}`);

const user = await getUser(1);
console.log(user.name);
```

Expected output:

```text
Leanne Graham
```

The check now lives in one place, and every request uses it.
