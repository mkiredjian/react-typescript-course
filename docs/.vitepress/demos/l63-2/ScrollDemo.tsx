import { useRef } from "react";

const items = Array.from({ length: 30 }, (_, index) => `Message ${index + 1}`);

function ScrollDemo() {
  const listRef = useRef<HTMLDivElement>(null);

  function scrollTo(position: number) {
    listRef.current?.scrollTo({ top: position, behavior: "smooth" });
  }

  return (
    <div>
      <button onClick={() => scrollTo(0)}>To the top</button>
      <button onClick={() => scrollTo(listRef.current?.scrollHeight ?? 0)}>
        To the bottom
      </button>
      <div ref={listRef} className="card" style={{ height: 120, overflowY: "auto" }}>
        {items.map((item) => (
          <p key={item}>{item}</p>
        ))}
      </div>
    </div>
  );
}

export default ScrollDemo;
