import { fetch } from "./server"; // remove this line to use the real fetch

export type Book = { id: number; title: string };
export type BookPage = { items: Book[]; page: number; pageCount: number };

export async function fetchBooks(page: number, signal?: AbortSignal): Promise<BookPage> {
  const response = await fetch(`/api/books?page=${page}`, { signal });
  if (!response.ok) throw new Error("The books could not be loaded");
  return response.json();
}
