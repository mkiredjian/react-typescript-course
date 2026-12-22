import { useCounter } from "./useCounter";

function TicketCounter() {
  const { count, increase, decrease, reset } = useCounter(1, { min: 1, max: 5 });

  return (
    <div>
      <button onClick={decrease}>−</button> {count} tickets{" "}
      <button onClick={increase}>+</button>
      <button onClick={reset}>Reset</button>
      <p>You can buy 1 to 5 tickets.</p>
    </div>
  );
}

export default TicketCounter;
