import { useState } from "react";
import { getTotal } from "./price";
import type { Order } from "./price";

const versions: Record<string, (order: Order) => number> = {
  "Correct code": getTotal,
  "> instead of >=": ({ ticketPrice, quantity, isStudent }) =>
    Math.round((ticketPrice * quantity * (isStudent ? 80 : quantity > 10 ? 90 : 100)) / 100),
  "Both discounts are added": ({ ticketPrice, quantity, isStudent }) =>
    Math.round(
      (ticketPrice * quantity * (100 - (isStudent ? 20 : 0) - (quantity >= 10 ? 10 : 0))) / 100,
    ),
  "Rounding is forgotten": ({ ticketPrice, quantity, isStudent }) =>
    (ticketPrice * quantity * (isStudent ? 80 : quantity >= 10 ? 90 : 100)) / 100,
};

const checks: { name: string; order: Order; expected: number }[] = [
  {
    name: "multiplies the price by the quantity",
    order: { ticketPrice: 4500, quantity: 2, isStudent: false },
    expected: 9000,
  },
  {
    name: "gives students 20% off",
    order: { ticketPrice: 4500, quantity: 1, isStudent: true },
    expected: 3600,
  },
  {
    name: "gives no group discount for 9 tickets",
    order: { ticketPrice: 1000, quantity: 9, isStudent: false },
    expected: 9000,
  },
  {
    name: "gives 10% off from 10 tickets",
    order: { ticketPrice: 1000, quantity: 10, isStudent: false },
    expected: 9000,
  },
  {
    name: "uses only the better discount",
    order: { ticketPrice: 1000, quantity: 10, isStudent: true },
    expected: 8000,
  },
  {
    name: "rounds to whole cents",
    order: { ticketPrice: 999, quantity: 1, isStudent: true },
    expected: 799,
  },
];

function TestLab() {
  const [version, setVersion] = useState("Correct code");
  const calculate = versions[version];

  return (
    <>
      <label>
        Version of the code:{" "}
        <select value={version} onChange={(event) => setVersion(event.target.value)}>
          {Object.keys(versions).map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </label>
      <ul style={{ listStyle: "none", padding: 0 }}>
        {checks.map(({ name, order, expected }) => {
          const received = calculate(order);
          return (
            <li key={name}>
              {received === expected
                ? `✅ ${name}`
                : `❌ ${name}: expected ${expected}, received ${received}`}
            </li>
          );
        })}
      </ul>
    </>
  );
}

export default TestLab;
