import { useState } from "react";
import type { ReactNode } from "react";
import QueryView from "../../ui/QueryView";
import { findBooks } from "./book";
import type { Book } from "./book";
import { useBooks } from "./useBooks";

/** renderActions: what can be done with a book is decided outside. */
function BookList({ renderActions }: { renderActions?: (book: Book) => ReactNode }) {
  const [search, setSearch] = useState("");
  const query = useBooks();

  return (
    <>
      <label>
        Search{" "}
        <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
      </label>
      <QueryView query={query}>
        {(books) => (
          <ul className="list">
            {findBooks(books, search).map((book) => (
              <li key={book.id}>
                <span>
                  <strong>{book.title}</strong>
                  <br />
                  {book.author}
                  {!book.isAvailable && ", borrowed"}
                </span>
                {renderActions?.(book)}
              </li>
            ))}
          </ul>
        )}
      </QueryView>
    </>
  );
}

export default BookList;
