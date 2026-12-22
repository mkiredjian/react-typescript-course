import { useState } from "react";
import TextField from "./TextField";

function FieldDemo() {
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");

  return (
    <form className="card">
      <TextField
        label="Email"
        type="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        error={email !== "" && !email.includes("@") ? "The @ is missing" : undefined}
      />
      <TextField
        label="City"
        hint="Optional"
        value={city}
        onChange={(event) => setCity(event.target.value)}
      />
    </form>
  );
}

export default FieldDemo;
