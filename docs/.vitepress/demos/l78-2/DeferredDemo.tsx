import { memo, useDeferredValue, useState } from "react";

function SlowItem({ text }: { text: string }) {
  const end = performance.now() + 1;
  while (performance.now() < end) {
    // Imitates a slow component: 1 ms for each item
  }
  return <li>{text}</li>;
}

const SlowList = memo(function SlowList({ search }: { search: string }) {
  return (
    <ul style={{ maxHeight: 120, overflowY: "auto" }}>
      {Array.from({ length: 200 }, (_, index) => (
        <SlowItem key={index} text={`Result ${index + 1} for "${search}"`} />
      ))}
    </ul>
  );
});

function DeferredDemo() {
  const [search, setSearch] = useState("");
  const [isOn, setIsOn] = useState(true);
  const deferredSearch = useDeferredValue(search);
  const listSearch = isOn ? deferredSearch : search;

  return (
    <div>
      <label>
        <input
          type="checkbox"
          checked={isOn}
          onChange={(event) => setIsOn(event.target.checked)}
        />{" "}
        Use useDeferredValue
      </label>
      <p>
        <label>
          Search{" "}
          <input value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>
      </p>
      <div style={{ opacity: search === listSearch ? 1 : 0.5 }}>
        <SlowList search={listSearch} />
      </div>
    </div>
  );
}

export default DeferredDemo;
