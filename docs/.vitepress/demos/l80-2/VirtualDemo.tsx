import { useRef } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";

const rows = Array.from({ length: 10_000 }, (_, index) => `Row ${index + 1}`);

function VirtualDemo() {
  const scrollRef = useRef<HTMLDivElement>(null);

  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 32,
    overscan: 5,
  });

  const visibleRows = virtualizer.getVirtualItems();

  return (
    <div>
      <div
        ref={scrollRef}
        className="card"
        style={{ height: 200, overflowY: "auto", padding: 0 }}
      >
        <div style={{ height: virtualizer.getTotalSize(), position: "relative" }}>
          {visibleRows.map((item) => (
            <div
              key={item.key}
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                height: item.size,
                transform: `translateY(${item.start}px)`,
                paddingLeft: 12,
              }}
            >
              {rows[item.index]}
            </div>
          ))}
        </div>
      </div>
      <p>
        {rows.length} rows, but only {visibleRows.length} exist in the page.
      </p>
    </div>
  );
}

export default VirtualDemo;
