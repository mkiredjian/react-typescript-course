import { useState } from "react";

type Limits = { min?: number; max?: number };

export function useCounter(
  start = 0,
  { min = -Infinity, max = Infinity }: Limits = {},
) {
  const [count, setCount] = useState(start);

  return {
    count,
    increase: () => setCount((current) => Math.min(max, current + 1)),
    decrease: () => setCount((current) => Math.max(min, current - 1)),
    reset: () => setCount(start),
  };
}
