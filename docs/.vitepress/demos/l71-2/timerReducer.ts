export type Phase = "focus" | "break";

export type TimerState = {
  phase: Phase;
  secondsLeft: number;
  isRunning: boolean;
  finishedSessions: number;
};

export type TimerAction =
  | { type: "toggled" }
  | { type: "secondsPassed"; seconds: number }
  | { type: "reset" };

export const DURATIONS: Record<Phase, number> = {
  focus: 25 * 60,
  break: 5 * 60,
};

export const initialTimer: TimerState = {
  phase: "focus",
  secondsLeft: DURATIONS.focus,
  isRunning: false,
  finishedSessions: 0,
};

export function timerReducer(state: TimerState, action: TimerAction): TimerState {
  switch (action.type) {
    case "toggled":
      return { ...state, isRunning: !state.isRunning };
    case "secondsPassed": {
      const secondsLeft = state.secondsLeft - action.seconds;
      if (secondsLeft > 0) return { ...state, secondsLeft };

      const nextPhase: Phase = state.phase === "focus" ? "break" : "focus";
      return {
        ...state,
        phase: nextPhase,
        secondsLeft: DURATIONS[nextPhase],
        finishedSessions: state.finishedSessions + (state.phase === "focus" ? 1 : 0),
      };
    }
    case "reset":
      return { ...initialTimer, finishedSessions: state.finishedSessions };
  }
}
