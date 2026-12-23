import { z } from "zod";

export const plans = ["basic", "pro", "business"] as const;
export const statuses = ["active", "paused"] as const;

export const customerInputSchema = z.object({
  name: z.string().trim().min(2, "Please enter at least 2 characters").max(80),
  email: z.email("Please enter an email address like name@mail.com"),
  plan: z.enum(plans),
  status: z.enum(statuses),
});
export type CustomerInput = z.infer<typeof customerInputSchema>;

export const customerSchema = customerInputSchema.extend({
  id: z.string(),
  createdAt: z.string(),
  version: z.number(),
});
export type Customer = z.infer<typeof customerSchema>;
