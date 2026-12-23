import { z } from "zod";

const eventSchema = z.object({
  id: z.string(),
  title: z.string(),
  ticketPrice: z.number(),
  available: z.number(),
});

export type ConcertEvent = z.infer<typeof eventSchema>;

const orderSchema = z.object({ orderNumber: z.string() });

async function send(path: string, init?: RequestInit): Promise<unknown> {
  const response = await fetch(path, init);
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const problem = z.object({ message: z.string() }).safeParse(body);
    throw new Error(problem.data?.message ?? "Something went wrong. Please try again.");
  }
  return body;
}

export async function fetchEvents(signal: AbortSignal): Promise<ConcertEvent[]> {
  return z.array(eventSchema).parse(await send("/api/events", { signal }));
}

export async function buyTickets(order: { eventId: string; quantity: number; isStudent: boolean }) {
  const body = await send("/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(order),
  });
  return orderSchema.parse(body);
}
