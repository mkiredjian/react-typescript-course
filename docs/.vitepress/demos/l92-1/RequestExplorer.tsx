import { useState } from "react";
import NetworkLog from "./NetworkLog";
import { fetch } from "./server"; // remove this line to use the real fetch

type Example = { label: string; url: string; method?: string; body?: unknown };

const examples: Example[] = [
  { label: "All products", url: "/api/products" },
  { label: "Product 1", url: "/api/products/1" },
  { label: "Product 99", url: "/api/products/99" },
  {
    label: "Create a lamp",
    url: "/api/products",
    method: "POST",
    body: { name: "Lamp", price: 40 },
  },
  { label: "Create without a name", url: "/api/products", method: "POST", body: { price: 40 } },
  { label: "Delete product 3", url: "/api/products/3", method: "DELETE" },
  { label: "A server error", url: "/api/broken" },
];

function RequestExplorer() {
  const [result, setResult] = useState("");

  async function send({ url, method = "GET", body }: Example) {
    setResult("Loading...");
    try {
      const response = await fetch(url, {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      const text = await response.text();
      setResult(`Status ${response.status}, ok: ${response.ok}\n${text || "(no body)"}`);
    } catch (error) {
      setResult(`No answer: ${String(error)}`);
    }
  }

  return (
    <>
      {examples.map((example) => (
        <button key={example.label} onClick={() => send(example)}>
          {example.label}
        </button>
      ))}
      <pre style={{ whiteSpace: "pre-wrap" }}>{result}</pre>
      <NetworkLog />
    </>
  );
}

export default RequestExplorer;
