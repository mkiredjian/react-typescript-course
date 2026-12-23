import { z } from "zod";
import { nothing, request } from "../../lib/http";
import { customerSchema } from "./customer";
import type { CustomerInput } from "./customer";
import { writeParams } from "./listParams";
import type { ListParams } from "./listParams";

const pageSchema = z.object({
  items: z.array(customerSchema),
  total: z.number(),
  page: z.number(),
  pageCount: z.number(),
});

const pathOf = (id: string) => `/customers/${encodeURIComponent(id)}`;

export const fetchCustomers = (params: ListParams, signal: AbortSignal) =>
  request(pageSchema, `/customers?${writeParams(params)}`, { signal });

export const fetchCustomer = (id: string) => request(customerSchema, pathOf(id));

export const createCustomer = (input: CustomerInput) =>
  request(customerSchema, "/customers", { method: "POST", body: input });

export const updateCustomer = (id: string, version: number, input: CustomerInput) =>
  request(customerSchema, pathOf(id), { method: "PUT", body: { ...input, version } });

export const deleteCustomer = (id: string) => request(nothing, pathOf(id), { method: "DELETE" });
