import { useState } from "react";
import { carefulServer, naiveServer } from "./shopServer";

const normalOrder = JSON.stringify({ productId: 1, quantity: 1, price: 900 }, null, 2);

function RequestLab() {
  const [text, setText] = useState(normalOrder);
  const [answers, setAnswers] = useState<string[]>([]);

  function handleSend() {
    try {
      const order = JSON.parse(text);
      setAnswers(
        [naiveServer(order), carefulServer(order)].map(
          ({ status, message }) => `${status}: ${message}`,
        ),
      );
    } catch {
      setAnswers(["This is not valid JSON", "This is not valid JSON"]);
    }
  }

  return (
    <>
      <label>
        POST /api/orders
        <br />
        <textarea
          rows={5}
          cols={30}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </label>
      <p>
        <button onClick={handleSend}>Send</button>
        <button onClick={() => setText(normalOrder)}>Reset</button>
      </p>
      {answers.length > 0 && (
        <dl>
          <dt>Server that believes everything</dt>
          <dd>{answers[0]}</dd>
          <dt>Careful server</dt>
          <dd>{answers[1]}</dd>
        </dl>
      )}
    </>
  );
}

export default RequestLab;
