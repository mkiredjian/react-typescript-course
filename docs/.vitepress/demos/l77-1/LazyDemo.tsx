import { lazy, Suspense, useState } from "react";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const HeavyChart = lazy(async () => {
  await wait(1200); // Only for this demo: imitates a slow connection
  return import("./HeavyChart");
});

function LazyDemo() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div>
      <button onClick={() => setIsOpen(!isOpen)}>{isOpen ? "Hide" : "Show"} the chart</button>
      {isOpen && (
        <Suspense fallback={<p>Loading the chart...</p>}>
          <HeavyChart />
        </Suspense>
      )}
    </div>
  );
}

export default LazyDemo;
