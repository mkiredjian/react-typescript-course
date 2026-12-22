import { useEffect, useState } from "react";

function Countdown() {
  const [seconds, setSeconds] = useState(10);

  useEffect(() => {
    if (seconds === 0) return;

    const timerId = setTimeout(() => setSeconds(seconds - 1), 1000);
    return () => clearTimeout(timerId);
  }, [seconds]);

  return (
    <div>
      <p>{seconds === 0 ? "Go!" : seconds}</p>
      <button onClick={() => setSeconds(10)}>Restart</button>
    </div>
  );
}

export default Countdown;
