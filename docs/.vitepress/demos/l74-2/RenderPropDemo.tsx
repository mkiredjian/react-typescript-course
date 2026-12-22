import { useState } from "react";
import type { ReactNode } from "react";

type Position = { x: number; y: number };

type MouseTrackerProps = {
  children: (position: Position) => ReactNode;
};

function MouseTracker({ children }: MouseTrackerProps) {
  const [position, setPosition] = useState<Position>({ x: 0, y: 0 });

  return (
    <div
      className="card"
      style={{ height: 100 }}
      onPointerMove={(event) => {
        const box = event.currentTarget.getBoundingClientRect();
        setPosition({
          x: Math.round(event.clientX - box.left),
          y: Math.round(event.clientY - box.top),
        });
      }}
    >
      {children(position)}
    </div>
  );
}

function RenderPropDemo() {
  return (
    <MouseTracker>
      {(position) => (
        <p>
          The pointer is at {position.x}, {position.y}
        </p>
      )}
    </MouseTracker>
  );
}

export default RenderPropDemo;
