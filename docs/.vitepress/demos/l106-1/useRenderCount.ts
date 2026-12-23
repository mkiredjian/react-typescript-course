import { useEffect, useRef } from "react";

/** Writes the number of renders into the element. Only for learning. */
export function useRenderCount() {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    if (ref.current) {
      ref.current.textContent = String(Number(ref.current.textContent) + 1);
    }
  });

  return ref;
}
