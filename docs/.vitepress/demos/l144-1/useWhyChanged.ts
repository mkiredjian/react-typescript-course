import { useEffect, useRef } from "react";

export function useWhyChanged(
  name: string,
  values: Record<string, unknown>,
  report: (text: string) => void = console.log,
) {
  const previousRef = useRef<Record<string, unknown> | null>(null);

  useEffect(() => {
    const previous = previousRef.current;
    previousRef.current = values;
    if (!previous) return;

    const changes = Object.keys(values).filter((key) => !Object.is(previous[key], values[key]));
    for (const key of changes) {
      const isSameContent = JSON.stringify(previous[key]) === JSON.stringify(values[key]);
      report(`${name}: "${key}" is ${isSameContent ? "a new object, same content" : "different"}`);
    }
    if (changes.length === 0) report(`${name}: rendered, but nothing changed`);
  });
}
