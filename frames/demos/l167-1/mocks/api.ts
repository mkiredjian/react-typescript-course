import { z } from "zod";

type Role = "admin" | "editor" | "viewer";
type User = { id: string; name: string; email: string; role: Role };
type Customer = {
  id: string;
  name: string;
  email: string;
  plan: "basic" | "pro" | "business";
  status: "active" | "paused";
  createdAt: string;
  version: number;
};
export type Session = { userId: string | null };

const PAGE_SIZE = 8;
const plans = ["basic", "pro", "business"] as const;

const customerInput = z.object({
  name: z.string().trim().min(2, "At least 2 characters").max(80),
  email: z.email("This is not an email address"),
  plan: z.enum(plans),
  status: z.enum(["active", "paused"]),
});

function createCustomers(today: Date): Customer[] {
  const firstNames = ["Anna", "Ben", "Carla", "David", "Elena", "Felix", "Gayane", "Hugo"];
  const lastNames = ["Sommer", "Petrosyan", "Rossi", "Novak", "Haddad", "Meyer", "Silva"];
  return Array.from({ length: 53 }, (_, index) => {
    const name = `${firstNames[index % 8]} ${lastNames[(index * 3) % 7]}`;
    const created = new Date(today.getTime() - index * 3.4 * 86_400_000);
    return {
      id: `c${index + 1}`,
      name,
      email: `${name.toLowerCase().replace(" ", ".")}${index + 1}@example.com`,
      plan: plans[index % 5 === 0 ? 2 : index % 2],
      status: index % 6 === 5 ? "paused" : "active",
      createdAt: created.toISOString().slice(0, 10),
      version: 1,
    };
  });
}

const json = (body: unknown, status = 200) => Response.json(body, { status });
const problem = (status: number, message: string, errors: Record<string, string> = {}) =>
  json({ message, errors }, status);
const noContent = () => new Response(null, { status: 204 });

export function createApi(today = new Date()) {
  let customers = createCustomers(today);
  let nextId = customers.length + 1;
  let users: User[] = [
    { id: "u1", name: "Anna Admin", email: "anna@example.com", role: "admin" },
    { id: "u2", name: "Ben Editor", email: "ben@example.com", role: "editor" },
    { id: "u3", name: "Carla Viewer", email: "carla@example.com", role: "viewer" },
  ];

  /** Checks the fields. An email may exist only once. */
  function readInput(body: unknown, ownId?: string) {
    const result = customerInput.safeParse(body);
    if (!result.success) {
      const errors = result.error.issues.map(({ path, message }) => [String(path[0]), message]);
      return { problem: problem(422, "Please check your input", Object.fromEntries(errors)) };
    }
    const { email } = result.data;
    if (customers.some((customer) => customer.email === email && customer.id !== ownId)) {
      const errors = { email: "There is already a customer with this email" };
      return { problem: problem(422, "Please check your input", errors) };
    }
    return { data: result.data };
  }

  function listCustomers(search: URLSearchParams) {
    const text = (search.get("q") ?? "").toLowerCase();
    const status = search.get("status") ?? "all";
    const sort = search.get("sort") ?? "name";
    const key = sort.replace("-", "") === "createdAt" ? "createdAt" : "name";
    const direction = sort.startsWith("-") ? -1 : 1;

    const found = customers
      .filter(({ name, email }) => `${name} ${email}`.toLowerCase().includes(text))
      .filter((customer) => status === "all" || customer.status === status)
      .toSorted((a, b) => direction * (a[key].localeCompare(b[key]) || a.id.localeCompare(b.id)));
    const pageCount = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
    const page = Math.min(Math.max(1, Number(search.get("page")) || 1), pageCount);
    const items = found.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
    return json({ items, total: found.length, page, pageCount });
  }

  function getStats() {
    const months = Array.from({ length: 6 }, (_, index) =>
      new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 5 + index, 1))
        .toISOString()
        .slice(0, 7),
    );
    return json({
      total: customers.length,
      active: customers.filter(({ status }) => status === "active").length,
      byPlan: plans.map((plan) => ({
        plan,
        count: customers.filter((customer) => customer.plan === plan).length,
      })),
      byMonth: months.map((month) => ({
        month,
        count: customers.filter(({ createdAt }) => createdAt.startsWith(month)).length,
      })),
    });
  }

  return async function handle(request: Request, session: Session): Promise<Response> {
    const url = new URL(request.url);
    const [, , resource, id] = url.pathname.split("/");
    const route = `${request.method} ${resource}${id ? "/:id" : ""}`;
    const body: unknown = await request.json().catch(() => null);

    if (route === "POST login") {
      const login = z.object({ email: z.string(), password: z.string() }).safeParse(body);
      const user = users.find(({ email }) => email === login.data?.email);
      if (!user || login.data?.password !== "demo") {
        return problem(401, "The email or the password is wrong");
      }
      session.userId = user.id;
      return json(user);
    }
    if (route === "POST logout") {
      session.userId = null;
      return noContent();
    }

    // From here on, everybody must be logged in
    const me = users.find((user) => user.id === session.userId);
    if (!me) return problem(401, "Please log in");
    if (route === "GET me") return json(me);
    if (route === "GET stats") return getStats();
    if (route === "GET customers") return listCustomers(url.searchParams);

    // The real protection. The app only hides the buttons
    const needsAdmin = resource === "users" || request.method === "DELETE";
    const needsEditor = request.method !== "GET";
    if (needsAdmin && me.role !== "admin") return problem(403, "Only for admins");
    if (needsEditor && me.role === "viewer") return problem(403, "You may only look");

    if (route === "GET users") return json(users);
    if (route === "PATCH users/:id") {
      const change = z.object({ role: z.enum(["admin", "editor", "viewer"]) }).safeParse(body);
      if (!change.success) return problem(422, "Unknown role");
      if (id === me.id) return problem(409, "You can't change your own role");
      users = users.map((user) => (user.id === id ? { ...user, ...change.data } : user));
      return json(users.find((user) => user.id === id));
    }
    if (route === "POST customers") {
      const input = readInput(body);
      if (input.problem) return input.problem;
      const createdAt = today.toISOString().slice(0, 10);
      const created = { ...input.data, id: `c${nextId++}`, createdAt, version: 1 };
      customers = [...customers, created];
      return json(created, 201);
    }

    const customer = customers.find((item) => item.id === id);
    if (resource !== "customers" || !customer) return problem(404, "This doesn't exist");
    if (request.method === "GET") return json(customer);
    if (request.method === "DELETE") {
      customers = customers.filter((item) => item.id !== id);
      return noContent();
    }
    if (request.method === "PUT") {
      const input = readInput(body, id);
      if (input.problem) return input.problem;
      const version = z.object({ version: z.number() }).safeParse(body).data?.version;
      if (version !== customer.version) {
        return problem(409, "Somebody else has changed this customer in the meantime");
      }
      const changed = { ...customer, ...input.data, version: customer.version + 1 };
      customers = customers.map((item) => (item.id === id ? changed : item));
      return json(changed);
    }
    return problem(405, "This is not possible");
  };
}
