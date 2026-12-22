import { useCallback, useState } from "react";

export function useToggle(initialValue = false) {
  const [isOn, setIsOn] = useState(initialValue);
  const toggle = useCallback(() => setIsOn((current) => !current), []);

  return [isOn, toggle] as const;
}
