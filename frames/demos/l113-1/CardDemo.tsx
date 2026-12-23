import { useState } from "react";
import ProductCard from "./ProductCard";
import "./card.css";

function CardDemo() {
  const [isOnSale, setIsOnSale] = useState(false);
  const [stock, setStock] = useState(60);

  return (
    <>
      <p>
        <label>
          <input
            type="checkbox"
            checked={isOnSale}
            onChange={(event) => setIsOnSale(event.target.checked)}
          />{" "}
          On sale
        </label>{" "}
        <label>
          Stock{" "}
          <input
            type="range"
            value={stock}
            onChange={(event) => setStock(Number(event.target.value))}
          />
        </label>
      </p>
      <ProductCard title="Desk lamp" price={40} isOnSale={isOnSale} stockPercent={stock} />
    </>
  );
}

export default CardDemo;
