import { useReducer } from "react";

type State = { past: string[]; present: string };
type Action = { type: "changed"; text: string } | { type: "undone" };

function undoReducer(state: State, action: Action): State {
  switch (action.type) {
    case "changed":
      return { past: [...state.past, state.present], present: action.text };
    case "undone": {
      const previous = state.past.at(-1);
      if (previous === undefined) return state;
      return { past: state.past.slice(0, -1), present: previous };
    }
  }
}

function UndoText() {
  const [state, dispatch] = useReducer(undoReducer, { past: [], present: "" });

  return (
    <div>
      <input
        value={state.present}
        aria-label="Text with undo"
        onChange={(event) => dispatch({ type: "changed", text: event.target.value })}
      />
      <button
        onClick={() => dispatch({ type: "undone" })}
        disabled={state.past.length === 0}
      >
        Undo ({state.past.length})
      </button>
    </div>
  );
}

export default UndoText;
