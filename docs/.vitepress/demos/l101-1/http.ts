import { fetch } from "./server"; // remove this line to use the real fetch

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

type Options = { method?: string; body?: unknown; signal?: AbortSignal };

let accessToken: string | null = null;
let refreshing: Promise<boolean> | null = null;

function send(url: string, { method = "GET", body, signal }: Options) {
  const headers = new Headers();
  if (body !== undefined) headers.set("Content-Type", "application/json");
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);

  return fetch(url, {
    method,
    headers,
    signal,
    credentials: "include",
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

async function readBody<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const problem = await response.json().catch(() => ({}));
    throw new ApiError(response.status, problem.message ?? "The request failed");
  }
  return response.status === 204 ? (undefined as T) : response.json();
}

async function refresh(): Promise<boolean> {
  const response = await send("/api/refresh", { method: "POST" });
  if (response.status === 401) {
    accessToken = null;
    return false;
  }
  accessToken = (await readBody<{ accessToken: string }>(response)).accessToken;
  return true;
}

function refreshOnce(): Promise<boolean> {
  refreshing ??= refresh().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

export async function request<T>(url: string, options: Options = {}): Promise<T> {
  let response = await send(url, options);
  if (response.status === 401 && (await refreshOnce())) {
    response = await send(url, options);
  }
  return readBody<T>(response);
}

export async function login(email: string, password: string): Promise<void> {
  const response = await send("/api/login", { method: "POST", body: { email, password } });
  accessToken = (await readBody<{ accessToken: string }>(response)).accessToken;
}

export async function logout(): Promise<void> {
  await readBody(await send("/api/logout", { method: "POST" }));
  accessToken = null;
}
