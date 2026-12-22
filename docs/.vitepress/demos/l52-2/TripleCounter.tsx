import { useState } from "react";

function TripleCounter() {
  const [count, setCount] = useState(0);

  function addThreeWrong() {
    setCount(count + 1);
    setCount(count + 1);
    setCount(count + 1);
  }

  function addThreeCorrect() {
    setCount((current) => current + 1);
    setCount((current) => current + 1);
    setCount((current) => current + 1);
  }

  return (
    <div>
      <p>Count: {count}</p>
      <button onClick={addThreeWrong}>+3 (wrong)</button>
      <button onClick={addThreeCorrect}>+3 (correct)</button>
    </div>
  );
}

export default TripleCounter;
