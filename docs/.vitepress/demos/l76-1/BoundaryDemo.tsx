import { useState } from "react";
import ErrorBoundary from "./ErrorBoundary";

function Chart({ isBroken }: { isBroken: boolean }) {
  if (isBroken) throw new Error("The chart has no data");
  return <p>📊 Sales are growing</p>;
}

function BoundaryDemo() {
  const [isBroken, setIsBroken] = useState(false);

  return (
    <div>
      <p>The header still works.</p>
      <ErrorBoundary fallback={<p role="alert">The chart can't be shown.</p>}>
        <Chart isBroken={isBroken} />
      </ErrorBoundary>
      <button onClick={() => setIsBroken(true)}>Break the chart</button>
    </div>
  );
}

export default BoundaryDemo;
