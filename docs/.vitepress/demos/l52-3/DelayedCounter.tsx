import { useState } from "react";

function DelayedCounter() {
  const [count, setCount] = useState(0);

  function addLater() {
    setTimeout(() => {
      setCount((current) => current + 1);
    }, 1000);
  }

  return <button onClick={addLater}>Add 1 after a second: {count}</button>;
}

export default DelayedCounter;
