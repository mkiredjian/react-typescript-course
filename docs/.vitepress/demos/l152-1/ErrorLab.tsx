import { useState } from "react";
import SafeArea from "./SafeArea";
import { ApiError, isUnexpected, toUserMessage } from "./errors";
import { hidePersonalData } from "./report";

const errors: Record<string, unknown> = {
  "No connection": new TypeError("Failed to fetch"),
  "403 from the server": new ApiError(403, "Role ADMIN required for anna@mail.com"),
  "503 from the server": new ApiError(503, "upstream timeout db-7"),
  "A bug": new TypeError("Cannot read properties of undefined (reading 'name')"),
};

function Statistics() {
  const [isBroken, setIsBroken] = useState(false);
  if (isBroken) throw errors["A bug"];
  return (
    <div className="card">
      Statistics <button onClick={() => setIsBroken(true)}>Break this area</button>
    </div>
  );
}

function ErrorLab() {
  const [name, setName] = useState("No connection");
  const error = errors[name];
  const { text, canRetry } = toUserMessage(error);

  return (
    <>
      <label>
        What happens?{" "}
        <select value={name} onChange={(event) => setName(event.target.value)}>
          {Object.keys(errors).map((key) => (
            <option key={key}>{key}</option>
          ))}
        </select>
      </label>
      <p>
        The user reads: <strong>{text}</strong> {canRetry && <button>Try again</button>}
      </p>
      <p className="hint">
        For the developers: {isUnexpected(error) ? hidePersonalData(String(error)) : "no report"}
      </p>
      <SafeArea name="statistics">
        <Statistics />
      </SafeArea>
    </>
  );
}

export default ErrorLab;
