import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchMe, login, logout } from "./usersApi";

export const meQuery = queryOptions({
  queryKey: ["me"],
  queryFn: fetchMe,
  staleTime: Infinity,
});

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: login,
    onSuccess: (user) => queryClient.setQueryData(meQuery.queryKey, user),
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: logout,
    onSuccess: () => {
      queryClient.setQueryData(meQuery.queryKey, null);
      // Nobody may find the data of the last user in the cache
      queryClient.removeQueries({ predicate: ({ queryKey }) => queryKey[0] !== "me" });
    },
  });
}
