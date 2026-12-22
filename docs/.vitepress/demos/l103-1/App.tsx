import { Link, Navigate, Route, Routes } from "react-router";
import NewProductPage from "./NewProductPage";
import ProductPage from "./ProductPage";
import ProductsPage from "./ProductsPage";

function App() {
  return (
    <>
      <nav>
        <Link to="/products">Products</Link> <Link to="/products/new">New product</Link>
      </nav>
      <Routes>
        <Route path="/" element={<Navigate to="/products" replace />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/products/new" element={<NewProductPage />} />
        <Route path="/products/:id" element={<ProductPage />} />
        <Route path="*" element={<p>This page doesn't exist.</p>} />
      </Routes>
    </>
  );
}

export default App;
