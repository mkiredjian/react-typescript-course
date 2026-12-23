import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { meQuery } from "../features/auth";
import { ApiError } from "../lib/http";

export function createQueryClient() {
  function handleError(error: Error) {
    const isLoggedIn = Boolean(queryClient.getQueryData(meQuery.queryKey));
    if (error instanceof ApiError && error.status === 401 && isLoggedIn) {
      queryClient.setQueryData(meQuery.queryKey, null);
    }
  }

  const queryClient = new QueryClient({
    queryCache: new QueryCache({ onError: handleError }),
    mutationCache: new MutationCache({ onError: handleError }),
    defaultOptions: {
      queries: {
        staleTime: 10_000,
        retry: (count, error) => count < 2 && !(error instanceof ApiError && error.status < 500),
      },
    },
  });
  return queryClient;
}
