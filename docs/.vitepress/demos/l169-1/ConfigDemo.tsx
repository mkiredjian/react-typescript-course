import { useState } from "react";
import { ConfigProvider, useConfig } from "./ConfigProvider";
import { loadConfig } from "./config";
import type { Config } from "./config";

const servers: Record<string, () => Response> = {
  Production: () => Response.json({ apiUrl: "/api" }),
  Staging: () => Response.json({ apiUrl: "https://api.staging.example.com", label: "TEST" }),
  "Without config.json": () =>
    new Response("<!doctype html>...", { headers: { "Content-Type": "text/html" } }),
};

function App() {
  const { apiUrl } = useConfig();
  return (
    <p>
      The app talks to <code>{apiUrl}</code>
    </p>
  );
}

function ConfigDemo() {
  const [result, setResult] = useState<Config | string>("Choose a server");

  async function start(name: string) {
    try {
      setResult(await loadConfig(async () => servers[name]()));
    } catch (error) {
      setResult(error instanceof Error ? error.message : "Unknown error");
    }
  }

  return (
    <>
      {Object.keys(servers).map((name) => (
        <button key={name} onClick={() => start(name)}>
          {name}
        </button>
      ))}
      <div className="card">
        {typeof result === "string" ? (
          <p role="status">{result}</p>
        ) : (
          <ConfigProvider config={result}>
            <App />
          </ConfigProvider>
        )}
      </div>
    </>
  );
}

export default ConfigDemo;
