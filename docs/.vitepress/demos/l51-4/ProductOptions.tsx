import { useState } from "react";

type Size = "S" | "M" | "L";
const SIZES: Size[] = ["S", "M", "L"];
const PRICE = 25;

function ProductOptions() {
  const [size, setSize] = useState<Size | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [isGift, setIsGift] = useState(false);

  const total = quantity * PRICE + (isGift ? 5 : 0);

  return (
    <section className="card">
      <h3>T-shirt</h3>

      <div>
        {SIZES.map((option) => (
          <button
            key={option}
            onClick={() => setSize(option)}
            aria-pressed={size === option}
          >
            {option}
          </button>
        ))}
      </div>

      <div>
        <button onClick={() => setQuantity(quantity - 1)} disabled={quantity === 1}>
          −
        </button>{" "}
        {quantity}{" "}
        <button onClick={() => setQuantity(quantity + 1)}>+</button>
      </div>

      <label>
        <input
          type="checkbox"
          checked={isGift}
          onChange={(event) => setIsGift(event.target.checked)}
        />{" "}
        Gift wrapping ($5)
      </label>

      <p>Total: ${total}</p>
      <button disabled={size === null}>
        {size === null ? "Choose a size" : "Add to cart"}
      </button>
    </section>
  );
}

export default ProductOptions;
