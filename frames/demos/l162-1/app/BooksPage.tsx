import { useQueryClient } from "@tanstack/react-query";
import { BookList, booksKey } from "../features/books";
import { BorrowButton } from "../features/loans";
import { WishButton } from "../features/wishlist";

/** Books, loans and wishes meet here, and only here. */
function BooksPage() {
  const queryClient = useQueryClient();

  return (
    <>
      <h1>Books</h1>
      <BookList
        renderActions={({ id, title, isAvailable }) =>
          isAvailable ? (
            <BorrowButton
              bookId={id}
              title={title}
              onBorrowed={() => queryClient.invalidateQueries({ queryKey: booksKey })}
            />
          ) : (
            <WishButton bookId={id} title={title} />
          )
        }
      />
    </>
  );
}

export default BooksPage;
