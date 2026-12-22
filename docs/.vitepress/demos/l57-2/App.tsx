import { useState } from "react";
import Button from "./Button";

function App() {
  const [isSaving, setIsSaving] = useState(false);

  function handleSave() {
    setIsSaving(true);
    setTimeout(() => setIsSaving(false), 1500);
  }

  return (
    <main>
      <Button variant="primary" isLoading={isSaving} onClick={handleSave}>
        Save
      </Button>
      <Button>Cancel</Button>
      <Button variant="danger" title="This can't be undone">
        Delete
      </Button>
      <Button disabled>Not available</Button>
    </main>
  );
}

export default App;
