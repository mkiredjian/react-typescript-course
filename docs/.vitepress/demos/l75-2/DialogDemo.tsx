import { useState } from "react";
import Dialog from "./Dialog";

function DialogDemo() {
  const [isOpen, setIsOpen] = useState(false);
  const [products, setProducts] = useState(["Laptop", "Mouse"]);

  function handleDelete() {
    setProducts(products.slice(0, -1));
    setIsOpen(false);
  }

  return (
    <div>
      <p>Products: {products.join(", ") || "none"}</p>
      <button onClick={() => setIsOpen(true)} disabled={products.length === 0}>
        Delete the last product
      </button>

      <Dialog isOpen={isOpen} title="Delete product?" onClose={() => setIsOpen(false)}>
        <p>You can't undo this.</p>
        <button onClick={() => setIsOpen(false)}>Cancel</button>
        <button onClick={handleDelete}>Delete</button>
      </Dialog>
    </div>
  );
}

export default DialogDemo;
