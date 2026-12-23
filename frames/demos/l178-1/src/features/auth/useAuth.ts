import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import type { User } from "../../../shared/schemas";
import { fetchMe, login, logout, register } from "./authApi";

export const meQuery = queryOptions({ queryKey: ["me"], queryFn: fetchMe, staleTime: Infinity });

function useStartSession<Input>(send: (input: Input) => Promise<User>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: send,
    onSuccess: (user) => queryClient.setQueryData(meQuery.queryKey, user),
  });
}

export const useLogin = () => useStartSession(login);
export const useRegister = () => useStartSession(register);

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: logout,
    onSuccess: () => {
      queryClient.setQueryData(meQuery.queryKey, null);
      queryClient.removeQueries({ predicate: ({ queryKey }) => queryKey[0] !== "me" });
    },
  });
}
