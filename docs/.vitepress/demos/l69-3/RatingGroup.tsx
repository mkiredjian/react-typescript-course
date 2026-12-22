import { useId, useState } from "react";

function RatingGroup({ question }: { question: string }) {
  const name = useId();
  const [value, setValue] = useState("");

  return (
    <fieldset>
      <legend>{question}</legend>
      {["bad", "okay", "good"].map((option) => (
        <label key={option}>
          <input
            type="radio"
            name={name}
            value={option}
            checked={value === option}
            onChange={(event) => setValue(event.target.value)}
          />{" "}
          {option}{" "}
        </label>
      ))}
    </fieldset>
  );
}

function Survey() {
  return (
    <div>
      <RatingGroup question="How is the course?" />
      <RatingGroup question="How is your coffee?" />
    </div>
  );
}

export { Survey as default };
