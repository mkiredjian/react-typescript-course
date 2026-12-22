import { fetch } from "./server"; // remove this line to use the real fetch

export class ApiError extends Error {
  readonly status: number;
  readonly fieldErrors: Record<string, string>;

  constructor(status: number, message: string, fieldErrors: Record<string, string> = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

type Options = { method?: string; body?: unknown; signal?: AbortSignal };

export async function request<T>(url: string, options: Options = {}): Promise<T> {
  const { method = "GET", body, signal } = options;

  const response = await fetch(url, {
    method,
    signal,
    headers: body === undefined ? {} : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (!response.ok) {
    const problem = await response.json().catch(() => ({}));
    const message = problem.message ?? `Request failed (${response.status})`;
    throw new ApiError(response.status, message, problem.errors);
  }
  if (response.status === 204) return undefined as T;
  return response.json();
}
