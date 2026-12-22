import { useReducer } from "react";

type Action =
  | { type: "added"; amount: number }
  | { type: "reset" };

function counterReducer(count: number, action: Action): number {
  switch (action.type) {
    case "added":
      return count + action.amount;
    case "reset":
      return 0;
  }
}

function ReducerCounter() {
  const [count, dispatch] = useReducer(counterReducer, 0);

  return (
    <div>
      <p>Count: {count}</p>
      <button onClick={() => dispatch({ type: "added", amount: 1 })}>+1</button>
      <button onClick={() => dispatch({ type: "added", amount: 10 })}>+10</button>
      <button onClick={() => dispatch({ type: "reset" })}>Reset</button>
    </div>
  );
}

export default ReducerCounter;
