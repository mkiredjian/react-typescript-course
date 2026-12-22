import { useState } from "react";

function load<T>(key: string, isValid: (value: unknown) => value is T, fallback: T): T {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? "null");
    return isValid(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

export function useStoredState<T>(
  key: string,
  isValid: (value: unknown) => value is T,
  fallback: T,
) {
  const [value, setValue] = useState(() => load(key, isValid, fallback));

  function save(next: T) {
    setValue(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // The storage is full or blocked. The app still works until it is closed.
    }
  }

  return [value, save] as const;
}
