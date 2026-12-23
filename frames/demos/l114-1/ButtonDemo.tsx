import { useRef, useState } from "react";
import Button from "./Button";

function ButtonDemo() {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [realClass, setRealClass] = useState("");

  return (
    <>
      <p>
        <Button ref={buttonRef}>Save</Button> <Button variant="secondary">Cancel</Button>{" "}
        <Button variant="danger">Delete</Button> <Button disabled>Disabled</Button>
      </p>
      <p>
        <Button size="large" onClick={() => setRealClass(buttonRef.current?.className ?? "")}>
          Show the real class names of "Save"
        </Button>
      </p>
      <code>{realClass}</code>
    </>
  );
}

export default ButtonDemo;
