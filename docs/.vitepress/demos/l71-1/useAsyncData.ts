import { useCallback, useEffect, useState } from "react";

type AsyncState<T> =
  | { status: "loading" }
  | { status: "success"; data: T }
  | { status: "error"; message: string };

export function useAsyncData<T>(load: () => Promise<T>) {
  const [state, setState] = useState<AsyncState<T>>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let isCurrent = true;

    load().then(
      (data) => {
        if (isCurrent) setState({ status: "success", data });
      },
      (error: unknown) => {
        const message = error instanceof Error ? error.message : "Unknown error";
        if (isCurrent) setState({ status: "error", message });
      },
    );

    return () => {
      isCurrent = false;
    };
  }, [load, attempt]);

  const reload = useCallback(() => {
    setState({ status: "loading" });
    setAttempt((current) => current + 1);
  }, []);

  return { state, reload };
}
