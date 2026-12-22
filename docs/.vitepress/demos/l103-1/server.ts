import { useSyncExternalStore } from "react";

type LogEntry = { id: number; text: string; status: string };

const products = [
  { id: 1, name: "Laptop", price: 900, liked: false },
  { id: 2, name: "Mouse", price: 20, liked: false },
  { id: 3, name: "Desk", price: 250, liked: true },
];
let nextId = 4;

const books = Array.from({ length: 23 }, (_, index) => ({
  id: index + 1,
  title: `Book ${index + 1}`,
}));

// ---- The log of all requests ----
let log: LogEntry[] = [];
let isOffline = false;
const listeners = new Set<() => void>();

function changeLog(next: LogEntry[]) {
  log = next;
  listeners.forEach((listener) => listener());
}

export function clearLog() {
  changeLog([]);
}

export function setOffline(value: boolean) {
  isOffline = value;
}

export function useLog() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => log,
  );
}

// ---- Login: each token is valid for a few seconds ----
const tokenLifetime = 8000;
const tokens = new Map<string, number>();
let hasSession = false; // in reality: a cookie that JavaScript can't read

function createToken() {
  const token = `token-${tokens.size + 1}`;
  tokens.set(token, Date.now() + tokenLifetime);
  return { accessToken: token };
}

function isLoggedIn(request: Request) {
  const token = request.headers.get("Authorization")?.replace("Bearer ", "") ?? "";
  return (tokens.get(token) ?? 0) > Date.now();
}

// ---- The answers ----
const json = (body: unknown, status = 200) => Response.json(body, { status });
const problem = (status: number, message: string, errors?: Record<string, string>) =>
  json({ message, errors }, status);

let flakyCount = 0;

async function answer(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const [, , resource, idText] = url.pathname.split("/");
  const id = Number(idText);
  const route = `${request.method} ${resource}`;

  if (resource === "products" && idText !== undefined) {
    const index = products.findIndex((product) => product.id === id);
    if (index === -1) return problem(404, "This product doesn't exist");
    if (request.method === "PATCH") {
      if (id === 2) return problem(500, "The server has a problem with the mouse");
      products[index] = { ...products[index], ...(await request.json()) };
    }
    if (request.method === "DELETE") {
      products.splice(index, 1);
      return new Response(null, { status: 204 });
    }
    return json(products[index]);
  }

  switch (route) {
    case "GET products": {
      const query = url.searchParams.get("q")?.toLowerCase() ?? "";
      return json(products.filter((product) => product.name.toLowerCase().includes(query)));
    }
    case "POST products": {
      const { name, price } = await request.json();
      const errors: Record<string, string> = {};
      if (!name) errors.name = "Please enter a name";
      if (!(price > 0)) errors.price = "The price must be greater than 0";
      if (Object.keys(errors).length > 0) return problem(422, "Please check your input", errors);
      if (products.some((product) => product.name === name)) {
        return problem(409, `There is already a product "${name}"`);
      }
      const product = { id: nextId++, name, price, liked: false };
      products.push(product);
      return json(product, 201);
    }
    case "GET books": {
      const page = Number(url.searchParams.get("page") ?? 1);
      const size = 5;
      return json({
        items: books.slice((page - 1) * size, page * size),
        page,
        pageCount: Math.ceil(books.length / size),
      });
    }
    case "POST login": {
      const { email, password } = await request.json();
      if (email !== "anna@example.com" || password !== "demo") {
        return problem(401, "The email or the password is wrong");
      }
      hasSession = true;
      return json(createToken());
    }
    case "POST refresh":
      return hasSession ? json(createToken()) : problem(401, "Please log in");
    case "POST logout":
      hasSession = false;
      return new Response(null, { status: 204 });
    case "GET me":
      return isLoggedIn(request)
        ? json({ name: "Anna", email: "anna@example.com" })
        : problem(401, "The token is missing or too old");
    case "GET orders":
      return isLoggedIn(request)
        ? json([{ id: 31, total: 920 }])
        : problem(401, "The token is missing or too old");
    case "GET flaky":
      flakyCount += 1;
      return flakyCount % 3 === 0
        ? json({ text: "It worked at the third attempt" })
        : problem(503, "The server is busy");
    case "GET broken":
      return problem(500, "Something went wrong on the server");
    default:
      return problem(404, "This address doesn't exist");
  }
}

function wait(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    signal.throwIfAborted();
    const timer = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });
}

let nextLogId = 1;

/** Works like the real `fetch`, but the answers come from this file. */
export async function fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const request = new Request(input, init);
  const { pathname, search } = new URL(request.url);
  const entry = { id: nextLogId++, text: `${request.method} ${pathname}${search}`, status: "..." };
  const finish = (status: string) =>
    changeLog(log.map((item) => (item.id === entry.id ? { ...item, status } : item)));
  changeLog([...log.slice(-5), entry]);

  try {
    await wait(pathname === "/api/slow" ? 10_000 : 600, request.signal);
  } catch (error) {
    finish("cancelled");
    throw error;
  }
  if (isOffline) {
    finish("no connection");
    throw new TypeError("Failed to fetch");
  }
  const response = await answer(request);
  finish(String(response.status));
  return response;
}
