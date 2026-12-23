import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { sortByUrgency } from "./loan";
import { borrowBook, extendLoan, fetchOpenLoans } from "./loansApi";

const loansKey = ["loans"];

export function useLoans() {
  return useQuery({ queryKey: loansKey, queryFn: fetchOpenLoans, select: sortByUrgency });
}

export function useLoanCount(): number {
  return useLoans().data?.length ?? 0;
}

export function useExtendLoan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: extendLoan,
    onSettled: () => queryClient.invalidateQueries({ queryKey: loansKey }),
  });
}

export function useBorrowBook() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: borrowBook,
    onSettled: () => queryClient.invalidateQueries({ queryKey: loansKey }),
  });
}
