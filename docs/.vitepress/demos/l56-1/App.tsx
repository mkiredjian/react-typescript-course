import { useState } from "react";
import ProductList from "./ProductList";
import SearchField from "./SearchField";

const allProducts = ["Laptop", "Mouse", "Desk", "Desk lamp"];

function App() {
  const [search, setSearch] = useState("");

  const visibleProducts = allProducts.filter((name) =>
    name.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <main>
      <SearchField value={search} onChange={setSearch} />
      <p>
        {visibleProducts.length} of {allProducts.length} products
      </p>
      <ProductList products={visibleProducts} />
    </main>
  );
}

export default App;
