import { z } from "zod";
import { request } from "../../lib/http";
import type { Book } from "./book";

const booksSchema = z.array(
  z.object({ id: z.number(), title: z.string(), author: z.string(), isAvailable: z.boolean() }),
);

export async function fetchBooks(): Promise<Book[]> {
  return booksSchema.parse(await request("/api/books"));
}
