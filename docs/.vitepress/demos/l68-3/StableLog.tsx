import { useCallback, useEffect, useState } from "react";

function Room({ name, onLog }: { name: string; onLog: (text: string) => void }) {
  useEffect(() => {
    onLog(`Entered ${name}`);
  }, [name, onLog]);

  return <p>Room: {name}</p>;
}

function StableLog() {
  const [name, setName] = useState("Kitchen");
  const [log, setLog] = useState<string[]>([]);

  const addLog = useCallback((text: string) => {
    setLog((current) => [...current, text]);
  }, []);

  return (
    <div>
      <button onClick={() => setName(name === "Kitchen" ? "Garden" : "Kitchen")}>
        Change room
      </button>
      <Room name={name} onLog={addLog} />
      <p>{log.join(" → ")}</p>
    </div>
  );
}

export default StableLog;
