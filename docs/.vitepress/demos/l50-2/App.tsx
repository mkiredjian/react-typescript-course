import { useState } from "react";
import ProductItem from "./ProductItem";

function App() {
  const [message, setMessage] = useState("Nothing happened yet");

  return (
    <main>
      <ProductItem
        name="Laptop"
        onAdd={() => setMessage("Laptop added")}
        onRate={(stars) => setMessage(`Laptop: ${stars} stars`)}
      />
      <ProductItem
        name="Mouse"
        onAdd={() => setMessage("Mouse added")}
        onRate={(stars) => setMessage(`Mouse: ${stars} stars`)}
      />
      <p>{message}</p>
    </main>
  );
}

export default App;
