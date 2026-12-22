import { useEffect, useState } from "react";

function Clock() {
  const [time, setTime] = useState(() => new Date());

  useEffect(() => {
    const timerId = setInterval(() => {
      setTime(new Date());
    }, 1000);

    return () => clearInterval(timerId);
  }, []);

  return <p>It is {time.toLocaleTimeString()}</p>;
}

export default Clock;
