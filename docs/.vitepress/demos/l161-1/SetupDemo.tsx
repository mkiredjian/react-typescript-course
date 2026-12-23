import { useState } from "react";
import { chooseSetup } from "./chooseSetup";
import type { Needs } from "./chooseSetup";

const questions: Record<keyof Needs, string> = {
  mustBeFoundByGoogle: "Search engines must find the content",
  isBehindLogin: "Everything is behind a login",
  changesRarely: "The content changes rarely",
  hasOwnBackend: "There is already a backend, for example Spring Boot",
};
const keys = Object.keys(questions) as (keyof Needs)[];

function SetupDemo() {
  const [needs, setNeeds] = useState<Needs>({
    mustBeFoundByGoogle: false,
    isBehindLogin: true,
    changesRarely: false,
    hasOwnBackend: true,
  });
  const { setup, reason } = chooseSetup(needs);

  return (
    <>
      {keys.map((key) => (
        <div key={key}>
          <label>
            <input
              type="checkbox"
              checked={needs[key]}
              onChange={(event) => setNeeds({ ...needs, [key]: event.target.checked })}
            />{" "}
            {questions[key]}
          </label>
        </div>
      ))}
      <p role="status">
        <strong>{setup}</strong>
        <br />
        {reason}
      </p>
    </>
  );
}

export default SetupDemo;
