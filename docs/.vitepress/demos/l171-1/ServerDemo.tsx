import { useState } from "react";
import { answer } from "./webServer";

const examples = [
  "/",
  "/customers",
  "/favicon.svg",
  "/assets/index-8OdPWJUe.js",
  "/assets/index-OLD.js",
  "/api/customers",
];

function ServerDemo() {
  const [path, setPath] = useState("/customers");
  const [hasFallback, setHasFallback] = useState(false);
  const { status, what, cache } = answer(path, hasFallback);

  return (
    <>
      <label>
        Address <input value={path} size={28} onChange={(event) => setPath(event.target.value)} />
      </label>
      <p>
        {examples.map((example) => (
          <button key={example} onClick={() => setPath(example)}>
            {example}
          </button>
        ))}
      </p>
      <label>
        <input
          type="checkbox"
          checked={hasFallback}
          onChange={(event) => setHasFallback(event.target.checked)}
        />{" "}
        try_files $uri /index.html
      </label>
      <p role="status">
        <strong>{status}</strong>: {what}
        <br />
        Keep in the browser: {cache}
      </p>
    </>
  );
}

export default ServerDemo;
