import type { ReactNode } from "react";

type Query<T> = { data: T | undefined; isError: boolean; refetch: () => unknown };

/** Shows loading and errors in the same way everywhere. */
function QueryView<T>({ query, children }: { query: Query<T>; children: (data: T) => ReactNode }) {
  if (query.data !== undefined) return <>{children(query.data)}</>;
  if (!query.isError) return <p>Loading...</p>;

  return (
    <div role="alert">
      <p>This could not be loaded.</p>
      <button type="button" onClick={() => query.refetch()}>
        Try again
      </button>
    </div>
  );
}

export default QueryView;
