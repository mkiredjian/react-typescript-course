import { useEffect, useState } from "react";

function usePointerPosition() {
  const [position, setPosition] = useState({ x: 0, y: 0 });

  useEffect(() => {
    function handleMove(event: PointerEvent) {
      setPosition({ x: Math.round(event.clientX), y: Math.round(event.clientY) });
    }
    window.addEventListener("pointermove", handleMove);
    return () => window.removeEventListener("pointermove", handleMove);
  }, []);

  return position;
}

function PointerDemo() {
  const { x, y } = usePointerPosition();
  return (
    <p>
      Pointer in the window: {x}, {y}
    </p>
  );
}

export default PointerDemo;
