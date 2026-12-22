import {
  QueryClient,
  QueryClientProvider,
  useInfiniteQuery,
} from "@tanstack/react-query";
import NetworkLog from "./NetworkLog";
import { fetchBooks } from "./books";

const queryClient = new QueryClient();

function Books() {
  const { data, isPending, isError, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useInfiniteQuery({
      queryKey: ["books", "infinite"],
      queryFn: ({ pageParam, signal }) => fetchBooks(pageParam, signal),
      initialPageParam: 1,
      getNextPageParam: (lastPage) =>
        lastPage.page < lastPage.pageCount ? lastPage.page + 1 : undefined,
    });

  if (isPending) return <p>Loading...</p>;
  if (isError) return <p role="alert">The books could not be loaded.</p>;

  const books = data.pages.flatMap((page) => page.items);

  return (
    <>
      <ul className="card" style={{ maxHeight: 180, overflowY: "auto" }}>
        {books.map((book) => (
          <li key={book.id}>{book.title}</li>
        ))}
      </ul>
      <p>{books.length} books on the page</p>
      <button disabled={!hasNextPage || isFetchingNextPage} onClick={() => fetchNextPage()}>
        {isFetchingNextPage ? "Loading..." : hasNextPage ? "Load more" : "That is everything"}
      </button>
    </>
  );
}

function InfiniteDemo() {
  return (
    <QueryClientProvider client={queryClient}>
      <Books />
      <NetworkLog />
    </QueryClientProvider>
  );
}

export default InfiniteDemo;
