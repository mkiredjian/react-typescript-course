import { clearLog, setOffline, useLog } from "./server";

function NetworkLog() {
  const log = useLog();

  return (
    <div className="card">
      <strong>Network</strong> <button onClick={clearLog}>Clear</button>{" "}
      <label>
        <input type="checkbox" onChange={(event) => setOffline(event.target.checked)} /> No
        connection
      </label>
      {log.length === 0 && <p className="hint">No requests yet</p>}
      {log.map((entry) => (
        <div key={entry.id}>
          <code>{entry.text}</code> → {entry.status}
        </div>
      ))}
    </div>
  );
}

export default NetworkLog;
