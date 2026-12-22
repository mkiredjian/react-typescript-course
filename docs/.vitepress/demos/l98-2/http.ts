import { fetch } from "./server"; // remove this line to use the real fetch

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
    throw new Error(problem.message ?? `Request failed (${response.status})`);
  }
  return response.status === 204 ? (undefined as T) : response.json();
}
