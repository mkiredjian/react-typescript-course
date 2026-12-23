import { z } from "zod";

export const orderSchema = z.object({
  customer: z.string().trim().min(1, "Please enter a name"),
  email: z.email("This is not an email address"),
  size: z.enum(["S", "M", "L"], "Choose S, M or L"),
  quantity: z.number("The quantity must be a number").int().min(1).max(10),
  giftText: z.string().max(100).optional(),
});

export type Order = z.infer<typeof orderSchema>;
