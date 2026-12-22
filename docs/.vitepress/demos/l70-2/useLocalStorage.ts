import { useEffect, useState } from "react";

export function useLocalStorage<T>(
  key: string,
  initialValue: T,
  isValid: (value: unknown) => value is T,
) {
  const [value, setValue] = useState<T>(() => {
    try {
      const text = localStorage.getItem(key);
      if (text === null) return initialValue;
      const saved: unknown = JSON.parse(text);
      return isValid(saved) ? saved : initialValue;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      console.error(`Could not save "${key}"`);
    }
  }, [key, value]);

  return [value, setValue] as const;
}
