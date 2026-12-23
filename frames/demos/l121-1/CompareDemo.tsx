import { useState } from "react";
import type { SubmitEvent } from "react";
import "./a11y.css";

function BadForm() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  return (
    <div className="box">
      <div className="title">Newsletter (bad)</div>
      <input
        placeholder="Email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />
      <br />
      <br />
      <div
        className="action"
        onClick={() => setMessage(email.includes("@") ? "Thank you!" : "Error")}
      >
        Subscribe
      </div>
      <div className="error-text">{message}</div>
    </div>
  );
}

function GoodForm() {
  const [error, setError] = useState("");
  const [isDone, setIsDone] = useState(false);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email"));
    const isValid = email.includes("@");
    setError(isValid ? "" : "Please enter an email address with an @.");
    setIsDone(isValid);
  }

  return (
    <section className="box" aria-labelledby="newsletter-title">
      <h2 className="title" id="newsletter-title">
        Newsletter (good)
      </h2>
      <form onSubmit={handleSubmit} noValidate>
        <label className="field">
          Email
          <input
            name="email"
            type="email"
            autoComplete="email"
            aria-invalid={error !== ""}
            aria-describedby="newsletter-error"
          />
        </label>
        <p className="error-text" id="newsletter-error">
          {error}
        </p>
        <button className="action">Subscribe</button>
        <p role="status">{isDone && "Thank you! Please check your emails."}</p>
      </form>
    </section>
  );
}

function CompareDemo() {
  return (
    <div className="pair">
      <BadForm />
      <GoodForm />
    </div>
  );
}

export default CompareDemo;
