import { z } from "zod";

const listSchema = z.object({
  q: z.string().trim().max(100).catch(""),
  status: z.enum(["all", "active", "paused"]).catch("all"),
  sort: z.enum(["name", "-name", "createdAt", "-createdAt"]).catch("name"),
  page: z.coerce.number().int().min(1).catch(1),
});

export type ListParams = z.infer<typeof listSchema>;
export type SortKey = "name" | "createdAt";

const defaults = listSchema.parse({});

export function readParams(search: URLSearchParams): ListParams {
  return listSchema.parse(Object.fromEntries(search));
}

/** Only values that are different from the default. So the address stays short. */
export function writeParams(params: ListParams): URLSearchParams {
  const search = new URLSearchParams();
  for (const key of ["q", "status", "sort", "page"] as const) {
    if (params[key] !== defaults[key]) search.set(key, String(params[key]));
  }
  return search;
}

/** A new filter always begins at page 1. */
export function changeParams(params: ListParams, change: Partial<ListParams>): ListParams {
  return { ...params, page: 1, ...change };
}

export function toggleSort(current: ListParams["sort"], key: SortKey): ListParams["sort"] {
  return current === key ? `-${key}` : key;
}
