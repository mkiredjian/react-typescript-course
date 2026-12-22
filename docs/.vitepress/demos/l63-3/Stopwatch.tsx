import { useEffect, useRef, useState } from "react";

function Stopwatch() {
  const [seconds, setSeconds] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const timerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    return () => window.clearInterval(timerRef.current);
  }, []);

  function handleStart() {
    setIsRunning(true);
    timerRef.current = window.setInterval(() => {
      setSeconds((current) => current + 0.1);
    }, 100);
  }

  function handleStop() {
    setIsRunning(false);
    window.clearInterval(timerRef.current);
  }

  return (
    <div>
      <p>{seconds.toFixed(1)} s</p>
      <button onClick={handleStart} disabled={isRunning}>
        Start
      </button>
      <button onClick={handleStop} disabled={!isRunning}>
        Stop
      </button>
      <button onClick={() => setSeconds(0)}>Reset</button>
    </div>
  );
}

export default Stopwatch;
