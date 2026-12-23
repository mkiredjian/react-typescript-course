import { useState } from "react";
import { formatMoney } from "./money";
import { getTotal } from "./price";

type Props = {
  ticketPrice: number;
  available: number;
  isBusy?: boolean;
  onBuy: (choice: { quantity: number; isStudent: boolean }) => void;
};

function TicketPicker({ ticketPrice, available, isBusy = false, onBuy }: Props) {
  const [quantity, setQuantity] = useState(1);
  const [isStudent, setIsStudent] = useState(false);

  if (available === 0) return <p>Sold out</p>;

  return (
    <div>
      <p>
        <button
          type="button"
          aria-label="One ticket less"
          disabled={quantity === 1}
          onClick={() => setQuantity(quantity - 1)}
        >
          −
        </button>{" "}
        <output aria-label="Number of tickets">{quantity}</output>{" "}
        <button
          type="button"
          aria-label="One ticket more"
          disabled={quantity === available}
          onClick={() => setQuantity(quantity + 1)}
        >
          +
        </button>
      </p>
      <label>
        <input
          type="checkbox"
          checked={isStudent}
          onChange={(event) => setIsStudent(event.target.checked)}
        />{" "}
        I am a student
      </label>
      <p>Total: {formatMoney(getTotal({ ticketPrice, quantity, isStudent }))}</p>
      <button type="button" disabled={isBusy} onClick={() => onBuy({ quantity, isStudent })}>
        {isBusy ? "Sending..." : "Buy"}
      </button>
    </div>
  );
}

export default TicketPicker;
