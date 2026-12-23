import { useState } from "react";
import type { SubmitEvent } from "react";

/** The agreement: somebody who can send a text. */
export type SendFeedback = (text: string) => Promise<void>;

function Feedback({ onSend }: { onSend: SendFeedback }) {
  const [status, setStatus] = useState<"open" | "sending" | "sent" | "failed">("open");

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = String(new FormData(event.currentTarget).get("text"));
    setStatus("sending");
    try {
      await onSend(text);
      setStatus("sent");
    } catch {
      setStatus("failed");
    }
  }

  if (status === "sent") return <p role="status">Thank you for your feedback!</p>;

  return (
    <form onSubmit={handleSubmit}>
      <label>
        Your feedback <input name="text" required />
      </label>
      <button disabled={status === "sending"}>Send</button>
      {status === "failed" && <p role="alert">This didn't work. Your text is still here.</p>}
    </form>
  );
}

export default Feedback;
