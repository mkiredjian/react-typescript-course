import type { Context } from "hono";
import type { z } from "zod";

/** An expected error. It becomes an answer for the browser. */
export class Problem extends Error {
  readonly status: 401 | 403 | 404 | 409 | 415 | 422 | 429;
  readonly fieldErrors: Record<string, string>;

  constructor(status: Problem["status"], message: string, fieldErrors = {}) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

/** Reads the body as JSON and checks it with a schema. */
export async function readBody<T>(c: Context, schema: z.ZodType<T>): Promise<T> {
  if (!c.req.header("Content-Type")?.includes("application/json")) {
    throw new Problem(415, "Please send JSON");
  }
  const body: unknown = await c.req.json().catch(() => null);
  const result = schema.safeParse(body);
  if (result.success) return result.data;

  const errors: Record<string, string> = {};
  for (const { path, message } of result.error.issues) errors[String(path[0] ?? "")] ??= message;
  throw new Problem(422, "Please check your input", errors);
}
