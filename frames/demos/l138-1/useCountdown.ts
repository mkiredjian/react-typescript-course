import { useEffect, useEffectEvent, useState } from "react";

export function useCountdown(seconds: number, onEnd: () => void): number {
  const [left, setLeft] = useState(seconds);
  const handleEnd = useEffectEvent(onEnd);

  useEffect(() => {
    const endsAt = Date.now() + seconds * 1000;
    const timer = setInterval(() => {
      const next = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setLeft(next);
      if (next === 0) {
        clearInterval(timer);
        handleEnd();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [seconds]);

  return left;
}

export function formatTime(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
