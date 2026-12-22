import { useState } from "react";

const products = [
  { id: 1, name: "Laptop", price: 900 },
  { id: 2, name: "Laptop bag", price: 40 },
  { id: 3, name: "Mouse", price: 20 },
];

function ProductSearch() {
  const [search, setSearch] = useState("");
  const [maxPrice, setMaxPrice] = useState(1000);

  const visible = products.filter(
    (product) =>
      product.name.toLowerCase().includes(search.toLowerCase()) &&
      product.price <= maxPrice,
  );
  const average =
    visible.length === 0
      ? 0
      : visible.reduce((sum, product) => sum + product.price, 0) / visible.length;

  return (
    <div>
      <label>
        Search <input value={search} onChange={(e) => setSearch(e.target.value)} />
      </label>
      <p>
        <label>
          Up to ${maxPrice}{" "}
          <input
            type="range"
            min={0}
            max={1000}
            step={10}
            value={maxPrice}
            onChange={(e) => setMaxPrice(Number(e.target.value))}
          />
        </label>
      </p>
      <p>
        {visible.map((product) => product.name).join(", ") || "Nothing found"} (average: $
        {average.toFixed(0)})
      </p>
    </div>
  );
}

export default ProductSearch;
