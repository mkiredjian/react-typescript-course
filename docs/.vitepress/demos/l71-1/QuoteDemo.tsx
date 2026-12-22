import { useAsyncData } from "./useAsyncData";

let calls = 0;

async function loadTip(): Promise<string> {
  await new Promise((resolve) => setTimeout(resolve, 700));
  calls++;
  if (calls % 2 === 1) throw new Error("The server didn't answer");
  return "Small components are easier to test.";
}

function QuoteDemo() {
  const { state, reload } = useAsyncData(loadTip);

  return (
    <div>
      {state.status === "loading" && <p>Loading...</p>}
      {state.status === "error" && <p role="alert">{state.message}</p>}
      {state.status === "success" && <p>💡 {state.data}</p>}
      <button onClick={reload} disabled={state.status === "loading"}>
        {state.status === "error" ? "Try again" : "Reload"}
      </button>
    </div>
  );
}

export default QuoteDemo;
