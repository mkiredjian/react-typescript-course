import { useRef, useState } from "react";
import { useWhyChanged } from "./useWhyChanged";

const fixedOptions = { sort: "price" };

function WhyDemo() {
  const [text, setText] = useState("jazz");
  const [renders, setRenders] = useState(1);
  const [isFixed, setIsFixed] = useState(false);
  const logRef = useRef<HTMLPreElement>(null);

  const options = isFixed ? fixedOptions : { sort: "price" };

  // Writes directly into the page, so that the log doesn't cause a new render
  useWhyChanged("Search", { text, options }, (line) => {
    if (logRef.current) logRef.current.textContent = `${line}\n${logRef.current.textContent}`;
  });

  return (
    <>
      <label>
        Search: <input value={text} onChange={(event) => setText(event.target.value)} />
      </label>
      <p>
        <button onClick={() => setRenders(renders + 1)}>Render again ({renders})</button>
      </p>
      <label>
        <input
          type="checkbox"
          checked={isFixed}
          onChange={(event) => setIsFixed(event.target.checked)}
        />{" "}
        Create "options" outside the component
      </label>
      <pre ref={logRef} aria-label="Log" style={{ maxHeight: 160, overflow: "auto" }} />
    </>
  );
}

export default WhyDemo;
