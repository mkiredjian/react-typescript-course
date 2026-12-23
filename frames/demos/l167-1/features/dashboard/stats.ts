import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { request } from "../../lib/http";

const statsSchema = z.object({
  total: z.number(),
  active: z.number(),
  byPlan: z.array(z.object({ plan: z.string(), count: z.number() })),
  byMonth: z.array(z.object({ month: z.string(), count: z.number() })),
});

export const statsQuery = queryOptions({
  queryKey: ["stats"],
  queryFn: ({ signal }) => request(statsSchema, "/stats", { signal }),
});

export function getPercent(part: number, total: number): number {
  return total === 0 ? 0 : Math.round((part / total) * 100);
}
