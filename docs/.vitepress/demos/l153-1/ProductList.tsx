import { useState } from "react";
import { filterProducts } from "./product";
import type { Product } from "./product";

type Props = {
  products: Product[];
  onlyInStock?: boolean;
  onSelect: (product: Product) => void;
};

const availabilityTexts = { "in-stock": "in stock", soon: "soon", "sold-out": "sold out" };

function ProductList({ products, onlyInStock = false, onSelect }: Props) {
  const [search, setSearch] = useState("");
  const visibleProducts = filterProducts(products, { search, onlyInStock });

  return (
    <>
      <label>
        Search{" "}
        <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
      </label>
      {visibleProducts.length === 0 && <p>No products found.</p>}
      <ul>
        {visibleProducts.map((product) => (
          <li key={product.id}>
            <button type="button" onClick={() => onSelect(product)}>
              {product.name}
            </button>{" "}
            {availabilityTexts[product.availability]}
          </li>
        ))}
      </ul>
    </>
  );
}

export default ProductList;
