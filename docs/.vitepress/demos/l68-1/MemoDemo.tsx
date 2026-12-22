import { memo, useState } from "react";

function wasteTime(milliseconds: number) {
  const end = performance.now() + milliseconds;
  while (performance.now() < end) {
    // Imitates a slow component
  }
}

const SlowChart = memo(function SlowChart({ value }: { value: number }) {
  wasteTime(150);
  return <p>📊 Slow chart for {value}</p>;
});

function MemoDemo() {
  const [value, setValue] = useState(1);
  const [text, setText] = useState("");

  return (
    <div>
      <label>
        Fast typing{" "}
        <input value={text} onChange={(event) => setText(event.target.value)} />
      </label>
      <button onClick={() => setValue(value + 1)}>New chart (slow)</button>
      <SlowChart value={value} />
    </div>
  );
}

export default MemoDemo;
