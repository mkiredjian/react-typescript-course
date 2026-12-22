import { useState } from "react";

function SaveButton() {
  const [isSaved, setIsSaved] = useState(false);

  function handleClick() {
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  }

  return (
    <button onClick={handleClick} disabled={isSaved}>
      {isSaved ? "Saved!" : "Save"}
    </button>
  );
}

export default SaveButton;
