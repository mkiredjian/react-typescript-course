import { useQuery } from "@tanstack/react-query";
import { fetchBooks } from "./booksApi";

export const booksKey = ["books"];

export function useBooks() {
  return useQuery({ queryKey: booksKey, queryFn: fetchBooks });
}
