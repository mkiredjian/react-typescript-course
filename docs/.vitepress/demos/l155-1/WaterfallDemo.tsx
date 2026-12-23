import { useState } from "react";
import { measure } from "./waterfall";
import type { Step } from "./waterfall";

const request = () => new Promise<void>((resolve) => setTimeout(resolve, 300));
const modes = ["one by one", "together"] as const;

function WaterfallDemo() {
  const [steps, setSteps] = useState<Step[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const total = Math.max(0, ...steps.map((step) => step.end));

  async function handleStart(mode: (typeof modes)[number]) {
    setIsRunning(true);
    setSteps([]);
    setSteps(await measure(mode, request));
    setIsRunning(false);
  }

  return (
    <>
      {modes.map((mode) => (
        <button key={mode} disabled={isRunning} onClick={() => handleStart(mode)}>
          Load {mode}
        </button>
      ))}
      <div style={{ margin: "12px 0" }}>
        {steps.map(({ name, start, end }) => (
          <div key={name} style={{ display: "flex", gap: 8, margin: "4px 0" }}>
            <span style={{ width: 60 }}>{name}</span>
            <span style={{ flex: 1 }}>
              <span
                style={{
                  display: "block",
                  marginLeft: `${start / 10}%`,
                  width: `${(end - start) / 10}%`,
                  background: "#3451b2",
                  color: "#fff",
                  borderRadius: 4,
                  paddingLeft: 6,
                }}
              >
                {Math.round(end - start)} ms
              </span>
            </span>
          </div>
        ))}
      </div>
      <p role="status">
        {isRunning ? "Loading..." : steps.length > 0 && `Finished after ${Math.round(total)} ms`}
      </p>
    </>
  );
}

export default WaterfallDemo;
