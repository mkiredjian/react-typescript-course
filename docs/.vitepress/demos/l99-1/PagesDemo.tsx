import { useEffect, useState } from "react";
import {
  QueryClient,
  QueryClientProvider,
  keepPreviousData,
  queryOptions,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import NetworkLog from "./NetworkLog";
import { fetchBooks } from "./books";

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 60_000 } },
});

const booksQuery = (page: number) =>
  queryOptions({
    queryKey: ["books", { page }],
    queryFn: ({ signal }) => fetchBooks(page, signal),
  });

function Books() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const { data, isPending, isError, isPlaceholderData } = useQuery({
    ...booksQuery(page),
    placeholderData: keepPreviousData,
  });

  const hasNext = data !== undefined && page < data.pageCount;

  useEffect(() => {
    if (hasNext) queryClient.prefetchQuery(booksQuery(page + 1));
  }, [hasNext, page, queryClient]);

  if (isPending) return <p>Loading...</p>;
  if (isError) return <p role="alert">The books could not be loaded.</p>;

  return (
    <>
      <ul style={{ opacity: isPlaceholderData ? 0.5 : 1 }}>
        {data.items.map((book) => (
          <li key={book.id}>{book.title}</li>
        ))}
      </ul>
      <button disabled={page === 1} onClick={() => setPage(page - 1)}>
        Previous
      </button>
      <button disabled={isPlaceholderData || !hasNext} onClick={() => setPage(page + 1)}>
        Next
      </button>{" "}
      Page {page} of {data.pageCount}
    </>
  );
}

function PagesDemo() {
  return (
    <QueryClientProvider client={queryClient}>
      <Books />
      <NetworkLog />
    </QueryClientProvider>
  );
}

export default PagesDemo;
