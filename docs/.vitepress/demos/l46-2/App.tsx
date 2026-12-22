import ProductCard from "./ProductCard";

function App() {
  return (
    <main>
      <ProductCard name="Laptop" price={900} description="Fast and light" isNew />
      <ProductCard name="Mouse" price={20} currency="€" />
    </main>
  );
}

export default App;
