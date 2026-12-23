import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "react-router";
import TicketPicker from "./TicketPicker";
import { buyTickets } from "./events";
import type { ConcertEvent } from "./events";
import { formatTime, useCountdown } from "./useCountdown";
import { useEvents } from "./useEvents";

const HOLD_SECONDS = 600;

function BuyTickets({ event }: { event: ConcertEvent }) {
  const [isExpired, setIsExpired] = useState(false);
  const left = useCountdown(HOLD_SECONDS, () => setIsExpired(true));
  const queryClient = useQueryClient();
  const purchase = useMutation({
    mutationFn: buyTickets,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["events"] }),
  });

  if (purchase.isSuccess) {
    return <p role="status">Thank you! Your order number is {purchase.data.orderNumber}.</p>;
  }
  if (isExpired) return <p role="alert">Your time is over. Please choose the concert again.</p>;

  return (
    <>
      <p>Your tickets are reserved for {formatTime(left)}</p>
      <TicketPicker
        ticketPrice={event.ticketPrice}
        available={event.available}
        isBusy={purchase.isPending}
        onBuy={(choice) => purchase.mutate({ eventId: event.id, ...choice })}
      />
      {purchase.isError && <p role="alert">{purchase.error.message}</p>}
    </>
  );
}

function EventPage() {
  const { id } = useParams();
  const { data: events, isError } = useEvents();
  const event = events?.find((item) => item.id === id);

  return (
    <>
      <p>
        <Link to="/">All concerts</Link>
      </p>
      {isError && !events && <p role="alert">The concert could not be loaded.</p>}
      {!isError && !events && <p>Loading...</p>}
      {events && !event && <p role="alert">This concert doesn't exist.</p>}
      {event && (
        <>
          <h1>{event.title}</h1>
          <BuyTickets key={event.id} event={event} />
        </>
      )}
    </>
  );
}

export default EventPage;
