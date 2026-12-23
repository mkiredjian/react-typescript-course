import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { meQuery } from "../features/users";
import { ApiError } from "../lib/http";

export function createQueryClient() {
  function handleError(error: Error) {
    if (error instanceof ApiError && error.status === 401 && queryClient.getQueryData(["me"])) {
      queryClient.setQueryData(meQuery.queryKey, null);
    }
  }

  const queryClient = new QueryClient({
    queryCache: new QueryCache({ onError: handleError }),
    mutationCache: new MutationCache({ onError: handleError }),
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: (count, error) => count < 2 && !(error instanceof ApiError && error.status < 500),
      },
    },
  });
  return queryClient;
}
