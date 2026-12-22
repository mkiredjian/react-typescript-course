import ProductTable from "./ProductTable";

const products = [
  { id: 1, name: "Laptop", price: 900, inStock: true },
  { id: 2, name: "Mouse", price: 20, inStock: true },
  { id: 3, name: "Desk", price: 300, inStock: false },
];

function App() {
  return <ProductTable products={products} />;
}

export default App;
