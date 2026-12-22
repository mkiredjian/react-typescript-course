import { useReducer } from "react";
import type { SubmitEvent } from "react";

type State = {
  email: string;
  status: "editing" | "sending" | "sent";
  error: string | null;
};

type Action =
  | { type: "emailChanged"; email: string }
  | { type: "submitFailed"; error: string }
  | { type: "submitStarted" }
  | { type: "submitSucceeded" };

const initialState: State = { email: "", status: "editing", error: null };

function formReducer(state: State, action: Action): State {
  switch (action.type) {
    case "emailChanged":
      return { ...state, email: action.email, error: null };
    case "submitStarted":
      return { ...state, status: "sending", error: null };
    case "submitFailed":
      return { ...state, status: "editing", error: action.error };
    case "submitSucceeded":
      return { ...initialState, status: "sent" };
  }
}

const sendEmail = async (email: string) => {
  await new Promise((resolve) => setTimeout(resolve, 800));
  if (!email.includes("@")) throw new Error("This is not an email address");
};

function ReducerForm() {
  const [state, dispatch] = useReducer(formReducer, initialState);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    dispatch({ type: "submitStarted" });
    try {
      await sendEmail(state.email);
      dispatch({ type: "submitSucceeded" });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      dispatch({ type: "submitFailed", error: message });
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <label>
        Newsletter{" "}
        <input
          value={state.email}
          onChange={(event) => dispatch({ type: "emailChanged", email: event.target.value })}
        />
      </label>
      <button type="submit" disabled={state.status === "sending"}>
        {state.status === "sending" ? "Sending..." : "Subscribe"}
      </button>
      {state.error && <p className="error">{state.error}</p>}
      {state.status === "sent" && <p role="status">Thank you!</p>}
    </form>
  );
}

export default ReducerForm;
