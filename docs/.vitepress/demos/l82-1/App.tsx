import { useState } from "react";
import { ErrorBoundary } from "react-error-boundary";
import NoticeProvider from "./NoticeProvider";
import { useNotify } from "./useNotify";

function SaveForm() {
  const notify = useNotify();
  const [name, setName] = useState("");

  function handleSave() {
    if (name.trim() === "") {
      notify("error", "Please enter a name first");
      return;
    }
    notify("success", `${name} was saved`);
    setName("");
  }

  return (
    <p>
      <label>
        Name <input value={name} onChange={(event) => setName(event.target.value)} />
      </label>
      <button onClick={handleSave}>Save</button>
    </p>
  );
}

function RiskyWidget() {
  const [isBroken, setIsBroken] = useState(false);
  if (isBroken) throw new Error("The widget is broken");
  return <button onClick={() => setIsBroken(true)}>Break this widget</button>;
}

function App() {
  return (
    <NoticeProvider>
      <h3>My shop</h3>
      <SaveForm />
      <ErrorBoundary
        fallbackRender={({ resetErrorBoundary }) => (
          <p role="alert">
            This part doesn't work.{" "}
            <button onClick={resetErrorBoundary}>Try again</button>
          </p>
        )}
      >
        <RiskyWidget />
      </ErrorBoundary>
    </NoticeProvider>
  );
}

export default App;
