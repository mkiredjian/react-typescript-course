import { z } from "zod";

const problemSchema = z.object({
  message: z.string().catch("Something went wrong"),
  errors: z.record(z.string(), z.string()).catch({}),
});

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

/** Sends a request, and checks the answer with a schema. */
export async function request<T>(
  schema: z.ZodType<T>,
  path: string,
  { method = "GET", body, signal }: Options = {},
): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method,
    signal,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const { message, errors } = problemSchema.parse(data ?? {});
    throw new ApiError(response.status, message, errors);
  }
  return schema.parse(data);
}

export const nothing = z.null();

export function getErrorText(error: unknown): string {
  if (error instanceof ApiError && error.status < 500) return error.message;
  return "This didn't work. Please try again.";
}
