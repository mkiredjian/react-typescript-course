import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import NetworkLog from "./NetworkLog";
import { ApiError, getJson } from "./http";

const queryClient = new QueryClient();

function shouldRetry(failureCount: number, error: Error) {
  if (error instanceof ApiError && error.status < 500) return false;
  return failureCount < 3;
}

function getMessage(error: Error) {
  if (error.name === "TimeoutError") return "The server is too slow.";
  if (error instanceof ApiError) return error.message;
  return "No connection.";
}

function Panel({ title, url }: { title: string; url: string }) {
  const { data, error, isFetching, failureCount, refetch } = useQuery({
    queryKey: ["panel", url],
    queryFn: ({ signal }) => getJson<unknown>(url, signal),
    enabled: false, // only for the demo: it starts with the button
    retry: shouldRetry,
    retryDelay: (attempt) => 500 * 2 ** attempt,
  });

  return (
    <section className="card">
      <strong>{title}</strong>{" "}
      <button disabled={isFetching} onClick={() => refetch()}>
        {error ? "Try again" : "Load"}
      </button>
      <p>
        {isFetching && failureCount === 0 && "Loading..."}
        {isFetching && failureCount > 0 && `This takes longer. Attempt ${failureCount + 1}...`}
        {!isFetching && error && <span role="alert">{getMessage(error)}</span>}
        {!isFetching && !error && data !== undefined && JSON.stringify(data)}
      </p>
    </section>
  );
}

function RetryDemo() {
  return (
    <QueryClientProvider client={queryClient}>
      <Panel title="A busy server" url="/api/flaky" />
      <Panel title="A wrong address" url="/api/unknown" />
      <Panel title="A very slow server" url="/api/slow" />
      <NetworkLog />
    </QueryClientProvider>
  );
}

export default RetryDemo;
