# Lesson 156: Mini-project, review and rebuild

Module 13, Chapter 2. The goal is to do a real code review: find security holes and unclear code, and then build it better. This lesson also reviews Chapter 2.

<LiveDemo name="l156-1/ReviewsDemo" />

This is the finished version: customers write reviews for a product. Try a text with `<b>`, a website such as `javascript:alert(1)`, and an empty form.

## 1. The task

A colleague asks for a review before it goes online. "It works, I have tested it!" And that is true. Read the code first, and **write down everything that you notice**. There are at least ten points.

```tsx
export default function Reviews({ id, user }: any) {
  const [data, setData] = useState<any>([]);
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");
  const [stars, setStars] = useState(5);

  useEffect(() => {
    fetch("https://api.shop.example/reviews?product=" + id + "&key=" + import.meta.env.VITE_SECRET_KEY)
      .then((r) => r.json())
      .then((d) => setData(d));
  }, []);

  const send = () => {
    fetch("https://api.shop.example/reviews", {
      method: "POST",
      headers: { Authorization: "Bearer " + localStorage.getItem("token") },
      body: JSON.stringify({ id, text, url, stars, userId: user.id, approved: user.role == "admin" }),
    })
      .then(() => setData([...data, { text, url, stars, name: user.name }]))
      .catch((e) => alert(e.message));
  };

  return (
    <div>
      {data.map((r: any, i: number) => (
        <div key={i}>
          {r.name} {r.stars}/5
          <div dangerouslySetInnerHTML={{ __html: r.text.replaceAll("\n", "<br>") }} />
          <a href={r.url}>Website</a>
          {user.role == "admin" && <span onClick={() => del(r.id)}>X</span>}
        </div>
      ))}
      <input placeholder="Text" onChange={(e) => setText(e.target.value)} />
      <input placeholder="Website" onChange={(e) => setUrl(e.target.value)} />
      <input type="number" onChange={(e) => setStars(+e.target.value)} />
      <div onClick={send}>Send</div>
    </div>
  );
}
```

## 2. The findings

A good review sorts by importance. "This must be changed before it goes online" is something else than "I would name it differently".

**🔴 Must be changed: security**

| # | Problem | Lesson |
| --- | --- | --- |
| 1 | `dangerouslySetInnerHTML` with a text from strangers: XSS for all visitors | 147 |
| 2 | `href={r.url}` without a check | 147 |
| 3 | `VITE_SECRET_KEY` is public, and it is also in the address | 149 |
| 4 | The token is in `localStorage`. Together with no. 1, every login can be stolen | 148 |
| 5 | `userId` and `approved` come from the browser. Everybody can write as somebody else, and approve themselves | 146 |

**🟠 Must be changed: bugs**

| # | Problem | Lesson |
| --- | --- | --- |
| 6 | `[]` instead of `[id]`: for another product, the old reviews stay | 60 |
| 7 | `response.ok` isn't checked. With an error 500, the review **seems** to be saved | 93 |
| 8 | No check of the input: empty text, 99 stars, `NaN` | 150 |
| 9 | `<div onClick>` doesn't work with the keyboard, and the fields have no labels | 121 |

**🟡 Should be changed: clean code**

| # | Problem | Lesson |
| --- | --- | --- |
| 10 | `any` hides the mistakes. `del` doesn't even exist, and TypeScript would say it | 35 |
| 11 | Loading, sending, form and list in one component | 154 |
| 12 | `data`, `d`, `r`, `i` | 153 |

Point 5 can't be repaired in React alone. The server must take the user from the session, and decide about the approval itself. In a review, you say so, and talk to the backend team.

**How to write a review:** ask and explain, instead of ordering. "What happens if somebody writes `<img onerror>` here?" is better than "This is wrong". And also write what is good.

## 3. The plan

```text
review.ts         types, schema, average      no React
ReviewForm.tsx    input and messages          knows no server
ReviewList.tsx    shows reviews               knows no server
Reviews.tsx       connects everything         gets the API as a prop
```

## 4. The rules

```ts
// src/review.ts
import { z } from "zod";

/** Returns an https address or nothing. "example.com" becomes "https://example.com/". */
const websiteSchema = z
  .string()
  .trim()
  .transform((text) => (text === "" || /^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text}`))
  .refine(
    (text) => text === "" || (URL.canParse(text) && new URL(text).protocol === "https:"),
    "Please enter an address like https://example.com",
  );

/** What the customer may decide. Name, user and approval come from the server. */
export const newReviewSchema = z.object({
  text: z.string().trim().min(10, "Please write at least 10 characters").max(1000),
  website: websiteSchema,
  stars: z.coerce.number().int().min(1, "Please choose 1 to 5 stars").max(5),
});
export type NewReview = z.infer<typeof newReviewSchema>;

export const reviewSchema = z.object({
  id: z.string(),
  author: z.string(),
  text: z.string(),
  website: websiteSchema.catch(""),
  stars: z.number().min(1).max(5),
});
export type Review = z.infer<typeof reviewSchema>;

export type ReviewsApi = {
  load: (productId: string) => Promise<Review[]>;
  add: (productId: string, review: NewReview) => Promise<Review>;
};

export function getAverage(reviews: Review[]): string | null {
  if (reviews.length === 0) return null;
  const sum = reviews.reduce((total, { stars }) => total + stars, 0);
  return (sum / reviews.length).toFixed(1);
}
```

- **Two schemas, because there are two borders.** The input is checked strictly. For reviews from the server, a broken website becomes an empty text (`.catch("")`), and the rest of the review is still shown.
- **`NewReview` has no `userId` and no `approved`.** They can't be sent by mistake.

## 5. The components

```tsx
// src/ReviewList.tsx
import type { Review } from "./review";

function ReviewList({ reviews }: { reviews: Review[] }) {
  if (reviews.length === 0) return <p>There are no reviews yet. Be the first!</p>;

  return (
    <ul style={{ listStyle: "none", padding: 0 }}>
      {reviews.map(({ id, author, stars, text, website }) => (
        <li key={id} className="card">
          <strong>{author}</strong>{" "}
          <span role="img" aria-label={`${stars} of 5 stars`}>
            {"★".repeat(stars)}
            {"☆".repeat(5 - stars)}
          </span>
          <p style={{ whiteSpace: "pre-line", overflowWrap: "anywhere" }}>{text}</p>
          {website && (
            <a href={website} target="_blank" rel="noopener noreferrer nofollow">
              {new URL(website).hostname}
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}

export default ReviewList;
```

`{text}` with `white-space: pre-line` shows line breaks, without any HTML. The XSS hole is gone, and the code is even shorter.

```tsx
// src/ReviewForm.tsx
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { newReviewSchema } from "./review";
import type { NewReview } from "./review";

type Props = { onSubmit: (review: NewReview) => Promise<void> };

function ReviewForm({ onSubmit }: Props) {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(newReviewSchema),
    defaultValues: { text: "", website: "", stars: "5" },
  });

  async function send(review: NewReview) {
    try {
      await onSubmit(review);
      reset();
    } catch {
      setError("root", { message: "Your review was not saved. Please try again." });
    }
  }

  return (
    <form onSubmit={(event) => handleSubmit(send)(event)} noValidate>
      <label>
        Stars{" "}
        <select {...register("stars")}>
          {[5, 4, 3, 2, 1].map((stars) => (
            <option key={stars}>{stars}</option>
          ))}
        </select>
      </label>
      <p>
        <label>
          Your review
          <br />
          <textarea rows={3} cols={34} aria-invalid={Boolean(errors.text)} {...register("text")} />
        </label>
      </p>
      <p className="error">{errors.text?.message}</p>
      <label>
        Your website (optional){" "}
        <input type="url" aria-invalid={Boolean(errors.website)} {...register("website")} />
      </label>
      <p className="error">{errors.website?.message}</p>
      <button disabled={isSubmitting}>{isSubmitting ? "Sending..." : "Send"}</button>
      {errors.root && <p role="alert">{errors.root.message}</p>}
    </form>
  );
}

export default ReviewForm;
```

```tsx
// src/Reviews.tsx
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import ReviewForm from "./ReviewForm";
import ReviewList from "./ReviewList";
import { getAverage } from "./review";
import type { NewReview, ReviewsApi } from "./review";

function Reviews({ productId, api }: { productId: string; api: ReviewsApi }) {
  const queryClient = useQueryClient();
  const queryKey = ["reviews", productId];
  const { data: reviews, isError } = useQuery({ queryKey, queryFn: () => api.load(productId) });
  const { mutateAsync: addReview } = useMutation({
    mutationFn: (review: NewReview) => api.add(productId, review),
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  });

  return (
    <section aria-label="Reviews">
      {isError && <p role="alert">The reviews could not be loaded.</p>}
      {!reviews && !isError && <p>Loading...</p>}
      {reviews && (
        <>
          <p>Average: {getAverage(reviews) ?? "–"}</p>
          <ReviewList reviews={reviews} />
        </>
      )}
      <ReviewForm
        onSubmit={async (review) => {
          await addReview(review);
        }}
      />
    </section>
  );
}

export default Reviews;
```

- `productId` is in the `queryKey`. Point 6 of the review can't happen anymore.
- After saving, the list comes **from the server** again. The screen never shows something that isn't saved (point 7).

In the shop, the real API looks like this. The login cookie is sent automatically, and there is no key:

```ts
// src/reviewsApi.ts
import { z } from "zod";
import { reviewSchema } from "./review";
import type { ReviewsApi } from "./review";

async function request(productId: string, init?: RequestInit): Promise<unknown> {
  const response = await fetch(`/api/products/${encodeURIComponent(productId)}/reviews`, init);
  if (!response.ok) throw new Error(`Reviews: status ${response.status}`);
  return response.json();
}

export const reviewsApi: ReviewsApi = {
  load: async (productId) => z.array(reviewSchema).parse(await request(productId)),
  add: async (productId, review) =>
    reviewSchema.parse(
      await request(productId, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(review),
      }),
    ),
};
```

::: details The code of the demo

```tsx
// src/ReviewsDemo.tsx
import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Reviews from "./Reviews";
import { reviewSchema } from "./review";
import type { Review, ReviewsApi } from "./review";

const wait = () => new Promise((resolve) => setTimeout(resolve, 400));

const saved: Review[] = [
  { id: "1", author: "Ben", text: "Very bright.\nI like it!", website: "", stars: 5 },
  // An attack that is already in the database
  reviewSchema.parse({
    id: "2",
    author: "Mallory",
    text: `<img src="x" onerror="alert('attack')"> Great lamp!`,
    website: "javascript:alert('attack')",
    stars: 1,
  }),
];

const demoApi: ReviewsApi = {
  load: async () => {
    await wait();
    return [...saved];
  },
  add: async (_productId, review) => {
    await wait();
    const added = { ...review, id: crypto.randomUUID(), author: "You" };
    saved.push(added);
    return added;
  },
};

function ReviewsDemo() {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <Reviews productId="lamp" api={demoApi} />
    </QueryClientProvider>
  );
}

export default ReviewsDemo;
```

:::

## 6. The tests

```tsx
// src/Reviews.test.tsx
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import Reviews from "./Reviews";
import { getAverage, newReviewSchema, reviewSchema } from "./review";
import type { Review, ReviewsApi } from "./review";

const good: Review = { id: "1", author: "Ben", text: "Very bright", website: "", stars: 4 };

function open(api: Partial<ReviewsApi> = {}) {
  const user = userEvent.setup();
  const fullApi: ReviewsApi = {
    load: vi.fn<ReviewsApi["load"]>().mockResolvedValue([good]),
    add: vi.fn<ReviewsApi["add"]>().mockResolvedValue(good),
    ...api,
  };
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const show = (productId: string) => (
    <QueryClientProvider client={queryClient}>
      <Reviews productId={productId} api={fullApi} />
    </QueryClientProvider>
  );
  const { rerender } = render(show("lamp"));
  return { user, api: fullApi, showProduct: (id: string) => rerender(show(id)) };
}

describe("rules", () => {
  it.each([
    ["", ""],
    ["example.com", "https://example.com"],
    ["https://example.com/a", "https://example.com/a"],
  ])("accepts the website '%s'", (website, expected) => {
    const review = newReviewSchema.parse({ text: "Very nice lamp", stars: "5", website });
    expect(review.website).toBe(expected);
  });

  it.each(["javascript:alert(1)", "JAVASCRIPT:alert(1)", "data:text/html,x", "http://x.example"])(
    "refuses the website '%s'",
    (website) => {
      const input = { text: "Very nice lamp", stars: "5", website };
      expect(newReviewSchema.safeParse(input).success).toBe(false);
      expect(reviewSchema.parse({ ...good, website }).website).toBe("");
    },
  );

  it("removes fields that the customer may not decide", () => {
    const input = { text: "Very nice lamp", stars: "5", website: "", approved: true, userId: 1 };
    expect(newReviewSchema.parse(input)).toEqual({ text: "Very nice lamp", stars: 5, website: "" });
  });

  it("calculates the average", () => {
    expect(getAverage([good, { ...good, stars: 5 }])).toBe("4.5");
    expect(getAverage([])).toBeNull();
  });
});

describe("page", () => {
  it("shows HTML from strangers only as text", async () => {
    const text = `<img src="x" onerror="alert(1)">`;
    open({ load: async () => [{ ...good, text }] });

    expect(await screen.findByText(text)).toBeVisible();
    expect(document.querySelector("img")).toBeNull();
  });

  it("sends only correct reviews", async () => {
    const { user, api } = open();
    await user.type(screen.getByLabelText("Your review"), "short");
    await user.click(screen.getByRole("button", { name: "Send" }));
    expect(await screen.findByText(/at least 10/)).toBeVisible();
    expect(api.add).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText("Your review"), " but now long enough");
    await user.selectOptions(screen.getByLabelText("Stars"), "3");
    await user.click(screen.getByRole("button", { name: "Send" }));

    await vi.waitFor(() => expect(api.load).toHaveBeenCalledTimes(2));
    expect(api.add).toHaveBeenCalledWith("lamp", {
      text: "short but now long enough",
      website: "",
      stars: 3,
    });
  });

  it("keeps the text if saving fails", async () => {
    const { user } = open({ add: async () => Promise.reject(new Error("500")) });
    await user.type(screen.getByLabelText("Your review"), "A long and honest review");
    await user.click(screen.getByRole("button", { name: "Send" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("not saved");
    expect(screen.getByLabelText("Your review")).toHaveValue("A long and honest review");
  });

  it("loads new reviews for another product", async () => {
    const load = vi.fn<ReviewsApi["load"]>(async (id) => [{ ...good, text: `About ${id}` }]);
    const { showProduct } = open({ load });
    expect(await screen.findByText("About lamp")).toBeVisible();

    showProduct("desk");
    expect(await screen.findByText("About desk")).toBeVisible();
  });
});
```

Almost every test belongs to a point of the review. If somebody brings back `dangerouslySetInnerHTML`, the first page test becomes red.

## 7. Checklist for your next review

**Security**

- [ ] Is there `dangerouslySetInnerHTML`, `innerHTML` or an unchecked `href`?
- [ ] Is anything secret in the code or in `VITE_...`?
- [ ] Does the browser send something that only the server should decide?
- [ ] Are answers and addresses checked?

**Behavior**

- [ ] What happens with an empty list, with an error, with a slow connection, with a double click?
- [ ] Does it work with the keyboard?
- [ ] Are there tests for the rules and for the last bug?

**Clarity**

- [ ] Do I understand each name without asking?
- [ ] Does each file have one reason to change?
- [ ] Is there something that nobody needs yet?

Don't review what a tool can find. Format, unused variables and missing `key`s belong to Prettier, Oxlint and TypeScript.

## 8. Improvements

1. **Easy:** the number of characters that are left.
2. **Medium:** a button "Delete" for the own reviews. Who checks if it is the own review?
3. **Medium:** sort by stars, with the order in the address (Lesson 87).
4. **Difficult:** write the server part in Spring Boot: `userId` from the session, `@Valid`, and at most one review per customer and product.

## Chapter 2 review

**Key takeaways**

- Expected errors are results. Unexpected errors go to one place, are reported, and don't destroy the whole page.
- Code is written for readers: names, early returns, possible states only.
- SOLID in React: reasons to change, `children`, real HTML behavior, small props, functions as dependencies.
- Performance: images, JavaScript and requests first, `memo` last.
- A review sorts by importance: security, bugs, clarity.

**Terminology**

| Term | Meaning |
| --- | --- |
| Discriminated result | A type that names every possible outcome |
| YAGNI | Don't build for a future that may never come |
| Refactoring | Better code with the same behavior |
| Core Web Vitals | Three values for the experience of the user |
| Waterfall | Requests that wait for each other without a reason |

**Knowledge assessment**

1. When do you use `throw`, and when a result with `status`?
2. What must not be in an error report?
3. Two components look the same. When should you combine them?
4. Why is `<Avatar name imageUrl>` often better than `<Avatar user>`?
5. A page is slow at the start. Where do you look first?
6. Which point of the review above can't be solved in React?

::: details Show the answers
1. `throw` for what the caller can't solve, or if a library needs it. A result for everything that belongs to normal life.
2. Passwords, tokens, personal data.
3. If they must change together for the same reason, and usually only the third time.
4. It works for everything with a name and a picture, and tests need less data.
5. At the images, and then at the amount of JavaScript.
6. Who the user is, and if a review is approved. The server must decide that.
:::

## Module 13 is complete

You know where an app can be attacked, and what makes code easy to change. In Module 14, you use this for a whole project: folders, features, and the borders between them.
