import { useEffect } from "react";
import { useFocusTimer } from "./useFocusTimer";

function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
}

function FocusTimer() {
  const { timer, dispatch } = useFocusTimer();
  const { phase, secondsLeft, isRunning, finishedSessions } = timer;
  const time = formatTime(secondsLeft);

  useEffect(() => {
    if (!isRunning) return;

    const oldTitle = document.title;
    document.title = `${time} ${phase}`;
    return () => {
      document.title = oldTitle;
    };
  }, [isRunning, time, phase]);

  return (
    <section className="card">
      <h3>{phase === "focus" ? "🎯 Focus" : "☕ Break"}</h3>
      <p style={{ fontSize: "2.5rem", margin: 0 }}>{time}</p>
      <button onClick={() => dispatch({ type: "toggled" })}>
        {isRunning ? "Pause" : "Start"}
      </button>
      <button onClick={() => dispatch({ type: "secondsPassed", seconds: 60 })}>
        Skip 60 s
      </button>
      <button onClick={() => dispatch({ type: "reset" })}>Reset</button>
      <p>Finished sessions: {finishedSessions}</p>
    </section>
  );
}

export default FocusTimer;
