import { z } from "zod";

const itemSchema = z.object({
  text: z.string().trim().min(1, "What is it?"),
  quantity: z.number("Number?").int().min(1, "At least 1"),
  price: z.number("Price?").positive("More than 0"),
});

const customerSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("private"),
    name: z.string().trim().min(1, "Please enter a name"),
  }),
  z.object({
    kind: z.literal("company"),
    name: z.string().trim().min(1, "Please enter the name of the company"),
    vatId: z.string().regex(/^[A-Z]{2}\w{6,12}$/, "For example DE123456789"),
  }),
]);

export const invoiceSchema = z.object({
  customer: customerSchema,
  items: z.array(itemSchema).min(1, "Please add at least one position"),
});

export type InvoiceInput = z.input<typeof invoiceSchema>;
export type InvoiceValues = z.output<typeof invoiceSchema>;
