import { useState } from "react";
import { client } from "./client";
import { getMessage } from "./getMessage";
import { installInterceptors } from "./interceptors";

type Product = { id: number; name: string; price: number };

function AxiosDemo() {
  const [lines, setLines] = useState<string[]>([]);
  const write = (line: string) => setLines((previous) => [...previous.slice(-7), line]);

  async function run(action: () => Promise<string>) {
    installInterceptors(write);
    try {
      write(await action());
    } catch (error) {
      write(`Message for the user: ${getMessage(error)}`);
    }
  }

  async function search() {
    const { data } = await client.get<Product[]>("/products", { params: { q: "de" } });
    return data.map((product) => product.name).join(", ");
  }

  async function create() {
    const { data } = await client.post<Product>("/products", { name: "Lamp", price: 40 });
    return `Created with id ${data.id}`;
  }

  async function openMissing() {
    const { data } = await client.get<Product>("/products/99");
    return data.name;
  }

  async function waitTooLong() {
    await client.get("/slow", { timeout: 1000 });
    return "This line is never reached";
  }

  return (
    <>
      <button onClick={() => run(search)}>Search "de"</button>
      <button onClick={() => run(create)}>Create a lamp</button>
      <button onClick={() => run(openMissing)}>Open product 99</button>
      <button onClick={() => run(waitTooLong)}>Slow request</button>
      <pre>{lines.join("\n")}</pre>
    </>
  );
}

export default AxiosDemo;
