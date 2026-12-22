import { useState } from "react";
import type { SubmitEvent } from "react";

function ContactForm() {
  const [message, setMessage] = useState("");

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email"));
    const topic = String(formData.get("topic"));

    setMessage(`We will write to ${email} about "${topic}".`);
  }

  return (
    <form onSubmit={handleSubmit}>
      <p>
        <label>
          Email <input name="email" type="email" required />
        </label>
      </p>
      <p>
        <label>
          Topic <input name="topic" defaultValue="A question" />
        </label>
      </p>
      <button type="submit">Send</button>
      <p>{message}</p>
    </form>
  );
}

export default ContactForm;
