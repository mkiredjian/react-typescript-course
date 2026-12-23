export type Book = { id: number; title: string; author: string; isAvailable: boolean };

export function findBooks(books: Book[], search: string): Book[] {
  const text = search.trim().toLowerCase();
  return books.filter(({ title, author }) => `${title} ${author}`.toLowerCase().includes(text));
}
