import { useState } from "react";

const products = Array.from({ length: 23 }, (_, index) => `Product ${index + 1}`);

function LoadMoreDemo() {
  const [count, setCount] = useState(5);
  const visible = products.slice(0, count);

  return (
    <div>
      <p>{visible.join(", ")}</p>
      {count < products.length ? (
        <button onClick={() => setCount(count + 5)}>
          Load more ({products.length - visible.length} left)
        </button>
      ) : (
        <p>That is everything.</p>
      )}
    </div>
  );
}

export default LoadMoreDemo;
