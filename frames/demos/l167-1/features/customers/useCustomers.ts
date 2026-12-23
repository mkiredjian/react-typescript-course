import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { fetchCustomers } from "./customersApi";
import type { ListParams } from "./listParams";

export function useCustomers(params: ListParams) {
  return useQuery({
    queryKey: ["customers", params],
    queryFn: ({ signal }) => fetchCustomers(params, signal),
    placeholderData: keepPreviousData,
  });
}
