import { useState } from "react";
import { z } from "zod";
import { orderSchema } from "./orderSchema";

const example = `{
  "customer": "  Anna ",
  "email": "anna@mail",
  "size": "XL",
  "quantity": 2,
  "color": "red"
}`;

function check(text: string) {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return "This is not valid JSON.";
  }
  const result = orderSchema.safeParse(data);
  return result.success
    ? `✅ Correct:\n${JSON.stringify(result.data, null, 2)}`
    : `❌ Problems:\n${z.prettifyError(result.error)}`;
}

function SchemaPlayground() {
  const [text, setText] = useState(example);

  return (
    <>
      <label>
        Data
        <br />
        <textarea
          rows={7}
          cols={34}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </label>
      <pre style={{ whiteSpace: "pre-wrap" }}>{check(text)}</pre>
    </>
  );
}

export default SchemaPlayground;
