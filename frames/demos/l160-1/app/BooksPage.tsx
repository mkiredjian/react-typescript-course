import { useQueryClient } from "@tanstack/react-query";
import { BookList, booksKey } from "../features/books";
import { BorrowButton } from "../features/loans";

/** Books and loans meet here, and only here. */
function BooksPage() {
  const queryClient = useQueryClient();

  return (
    <>
      <h1>Books</h1>
      <BookList
        renderActions={(book) =>
          book.isAvailable && (
            <BorrowButton
              bookId={book.id}
              title={book.title}
              onBorrowed={() => queryClient.invalidateQueries({ queryKey: booksKey })}
            />
          )
        }
      />
    </>
  );
}

export default BooksPage;
