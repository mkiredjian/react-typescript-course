import { useRef } from "react";
import type { ComponentProps } from "react";

function FancyInput(props: ComponentProps<"input">) {
  return <input className="card" {...props} />;
}

function SearchPage() {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div>
      <FancyInput ref={inputRef} aria-label="Search" placeholder="Search..." />
      <button onClick={() => inputRef.current?.select()}>Select the text</button>
    </div>
  );
}

export default SearchPage;
