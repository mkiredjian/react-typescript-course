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

type ErrorBody = { message?: string; errors?: Record<string, string> };

async function createError(response: Response): Promise<ApiError> {
  // The body of an error may be HTML or empty, so this must not fail
  const body: ErrorBody = await response.json().catch(() => ({}));
  const message = body.message ?? `Request failed (${response.status})`;
  return new ApiError(response.status, message, body.errors);
}

type Options = { method?: string; body?: unknown; signal?: AbortSignal };

export async function request(url: string, options: Options = {}): Promise<unknown> {
  const { method = "GET", body, signal } = options;

  const response = await fetch(url, {
    method,
    signal,
    headers: body === undefined ? {} : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (!response.ok) throw await createError(response);
  if (response.status === 204) return undefined;
  return response.json();
}
