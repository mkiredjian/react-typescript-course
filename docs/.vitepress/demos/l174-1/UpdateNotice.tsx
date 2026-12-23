import { useEffect, useEffectEvent, useState } from "react";

type Props = {
  /** Asks the server. */
  check: () => Promise<boolean>;
  onReload: () => void;
  intervalMs?: number;
};

function UpdateNotice({ check, onReload, intervalMs = 5 * 60_000 }: Props) {
  const [isAvailable, setIsAvailable] = useState(false);

  const checkNow = useEffectEvent(async () => {
    if (document.visibilityState === "hidden") return;
    if (await check()) setIsAvailable(true);
  });

  useEffect(() => {
    if (isAvailable) return;
    const handleCheck = () => void checkNow();
    const timer = setInterval(handleCheck, intervalMs);
    document.addEventListener("visibilitychange", handleCheck);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", handleCheck);
    };
  }, [isAvailable, intervalMs]);

  return (
    <div role="status">
      {isAvailable && (
        <p className="card">
          There is a new version. <button onClick={onReload}>Load it now</button>
        </p>
      )}
    </div>
  );
}

export default UpdateNotice;
