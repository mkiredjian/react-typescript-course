import { useEffect, useReducer } from "react";
import { initialTimer, timerReducer } from "./timerReducer";
import type { TimerState } from "./timerReducer";

const STORAGE_KEY = "focus-sessions";

function loadTimer(initial: TimerState): TimerState {
  const saved = Number(localStorage.getItem(STORAGE_KEY));
  const isValid = Number.isInteger(saved) && saved >= 0;
  return { ...initial, finishedSessions: isValid ? saved : 0 };
}

export function useFocusTimer() {
  const [timer, dispatch] = useReducer(timerReducer, initialTimer, loadTimer);
  const { isRunning, finishedSessions } = timer;

  useEffect(() => {
    if (!isRunning) return;

    const timerId = setInterval(() => {
      dispatch({ type: "secondsPassed", seconds: 1 });
    }, 1000);
    return () => clearInterval(timerId);
  }, [isRunning]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, String(finishedSessions));
  }, [finishedSessions]);

  return { timer, dispatch };
}
