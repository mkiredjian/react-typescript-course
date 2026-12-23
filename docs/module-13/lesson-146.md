# Lesson 146: Never trust the browser

Module 13, Chapter 1. The goal is to understand which part of an app can protect something, and which part can't.

## The most important sentence of this chapter

> Everything in the browser belongs to the user.

Your React app is a guest on a foreign computer. The user can read every file, change every value, and send any request to your server, even without your app. This isn't an attack yet. Everybody can open the developer tools.

So the frontend can make an app **comfortable**, but only the server can make it **safe**.

| | In the browser | On the server |
| --- | --- | --- |
| Check a form | A quick, friendly message | **The real check** |
| Hide the button "Delete" | A tidy page | **Refuse the request** |
| Calculate the total | The user sees it immediately | **Calculate it again** |
| Protect a route | No confusing empty page | **Don't send the data** |

As a Java developer, you know the right column: `@PreAuthorize`, `@Valid`, and so on. This chapter is about the left column, and about what goes wrong if somebody confuses the two.

## Try the attack

This is a shop with a small server. The box shows the request that the app would send. Buy the laptop normally first. Then change the request, for example `"price": 1`, and send it again.

```ts
// src/shopServer.ts
export type OrderRequest = { productId: number; quantity: number; price: number };
type Answer = { status: number; message: string };

const prices: Record<number, number> = { 1: 900, 2: 20 };

/** ❌ Believes everything that the browser sends. */
export function naiveServer(order: OrderRequest): Answer {
  return { status: 201, message: `Sold for €${order.price * order.quantity}` };
}

/** ✅ Uses only what the customer may decide: product and quantity. */
export function carefulServer(order: OrderRequest): Answer {
  const price = prices[order.productId];
  if (price === undefined) return { status: 404, message: "This product doesn't exist" };
  if (!Number.isInteger(order.quantity) || order.quantity < 1 || order.quantity > 10) {
    return { status: 400, message: "The quantity must be from 1 to 10" };
  }
  return { status: 201, message: `Sold for €${price * order.quantity}` };
}
```

```tsx
// src/RequestLab.tsx
import { useState } from "react";
import { carefulServer, naiveServer } from "./shopServer";

const normalOrder = JSON.stringify({ productId: 1, quantity: 1, price: 900 }, null, 2);

function RequestLab() {
  const [text, setText] = useState(normalOrder);
  const [answers, setAnswers] = useState<string[]>([]);

  function handleSend() {
    try {
      const order = JSON.parse(text);
      setAnswers(
        [naiveServer(order), carefulServer(order)].map(
          ({ status, message }) => `${status}: ${message}`,
        ),
      );
    } catch {
      setAnswers(["This is not valid JSON", "This is not valid JSON"]);
    }
  }

  return (
    <>
      <label>
        POST /api/orders
        <br />
        <textarea
          rows={5}
          cols={30}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </label>
      <p>
        <button onClick={handleSend}>Send</button>
        <button onClick={() => setText(normalOrder)}>Reset</button>
      </p>
      {answers.length > 0 && (
        <dl>
          <dt>Server that believes everything</dt>
          <dd>{answers[0]}</dd>
          <dt>Careful server</dt>
          <dd>{answers[1]}</dd>
        </dl>
      )}
    </>
  );
}

export default RequestLab;
```

<LiveDemo name="l146-1/RequestLab" />

Also try `"quantity": -5`. The first server would **pay** the customer.

The careful server doesn't check the price. It **ignores** it. That is the better idea: what isn't sent can't be manipulated. So the app shouldn't send the price at all.

## The most frequent hole: access

There is a famous list of the ten most important risks for web applications, the [**OWASP Top 10**](https://owasp.org/Top10/2025/). Number one in the edition from 2025 is "Broken Access Control": people can see or do something that isn't theirs. In practice, it often looks like this:

```text
GET /api/invoices/1041   → my invoice
GET /api/invoices/1042   → the invoice of somebody else?
```

The server checks if the user is logged in, but not if this invoice **belongs** to the user. An attacker only has to count.

- **The server** must check for each object: may this user do this with this object?
- **A UUID instead of a number** makes guessing harder. It doesn't replace the check.
- **A wrong answer in the frontend:** "The link to other invoices isn't shown anywhere."

## Don't send too much

This component shows only the name:

```tsx
<p>{user.name}</p>
```

But the answer in the Network tab contains everything:

```json
{ "name": "Anna", "email": "anna@mail.com", "birthday": "1995-04-02", "internalNote": "pays late" }
```

What is in the answer has been **published** to this user, whether you show it or not. In Java, this is the reason for a DTO instead of the entity. If you see more fields in the Network tab than you need, tell the backend team.

## Think like an attacker

Before you build something, ask four questions. This is called **threat modeling**, and five minutes are enough:

1. **What is valuable here?** Money, addresses, access to an account.
2. **Who could want it?** A curious customer, a competitor, a script that tries every site.
3. **Where does data come in?** Forms, addresses, files, other APIs, texts of other users.
4. **What is the worst that can happen?** Then protect that first.

**Example, comments below a product:** the text comes from strangers and is shown to everybody. The worst case is foreign code in the browser of a customer. This leads directly to the next lesson.

## Several layers

No protection is perfect. So professionals use several, and each one assumes that the others have failed. An example for the question "Only an admin may delete":

```text
Button is hidden        → for order on the page
Route is protected      → for order in the app
Server checks the role  → the real protection
Log of all deletions    → you notice it if something goes wrong
Backup                  → you can repair it
```

## Common mistakes

| Mistake | Why it doesn't help |
| --- | --- |
| "The field is `disabled`" | The user can remove that in the Elements tab |
| "The address is secret" | It is in the JavaScript files |
| "The code is minified" | It can be read nevertheless |
| "TypeScript doesn't allow that value" | Types don't exist at runtime, and not on the network |
| "Our users don't do that" | Attackers use scripts that try every site |

## Exercises

**Exercise 1.** Which check is only for comfort, and which one is real protection?

- a) `maxLength={100}` in an `<input>`
- b) The database refuses a second account with the same email
- c) `<RequireAdmin>` around a route
- d) The server returns 403

**Exercise 2.** An app sends `{ "userId": 7, "rating": 5 }` to save a rating. What is wrong? How would you change it?

**Exercise 3.** Do a threat model for "Upload a profile picture". Find at least three problems.

## Solutions

**Exercise 1.** Comfort: a and c. Protection: b and d.

**Exercise 2.** The browser says who the user is, so everybody can rate in the name of others. The server knows the user from the session or the token. Send only `{ "rating": 5 }`.

**Exercise 3.** For example: a very large file fills the disk. The file isn't an image, but a program or an HTML page. The picture contains the place where it was taken (GPS data). A user changes the picture of somebody else. All of these checks belong on the server.
