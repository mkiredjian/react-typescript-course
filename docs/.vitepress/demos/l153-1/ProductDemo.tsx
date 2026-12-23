import { useState } from "react";
import ProductList from "./ProductList";
import type { Product } from "./product";

const products: Product[] = [
  { id: "a", name: "Desk lamp", availability: "in-stock" },
  { id: "b", name: "Floor lamp", availability: "soon" },
  { id: "c", name: "Desk", availability: "sold-out" },
];

function ProductDemo() {
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [selected, setSelected] = useState<Product | null>(null);

  return (
    <>
      <label>
        <input
          type="checkbox"
          checked={onlyInStock}
          onChange={(event) => setOnlyInStock(event.target.checked)}
        />{" "}
        Only in stock
      </label>
      <br />
      <ProductList products={products} onlyInStock={onlyInStock} onSelect={setSelected} />
      <p>Selected: {selected?.name ?? "nothing"}</p>
    </>
  );
}

export default ProductDemo;
