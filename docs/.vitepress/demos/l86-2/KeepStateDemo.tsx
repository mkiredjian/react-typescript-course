import { useState } from "react";
import { Link, Route, Routes, useParams } from "react-router";
import DemoBrowser from "./DemoBrowser";

function QuantityForm() {
  const [quantity, setQuantity] = useState(1);
  return (
    <p>
      Quantity: {quantity} <button onClick={() => setQuantity(quantity + 1)}>+1</button>
    </p>
  );
}

function ProductPage() {
  const { productId } = useParams();
  return (
    <>
      <h3>Product {productId}</h3>
      <p className="hint">Without a key:</p>
      <QuantityForm />
      <p className="hint">With a key:</p>
      <QuantityForm key={productId} />
    </>
  );
}

function KeepStateDemo() {
  return (
    <DemoBrowser start="/products/1">
      <Link to="/products/1">Product 1</Link> <Link to="/products/2">Product 2</Link>
      <Routes>
        <Route path="/products/:productId" element={<ProductPage />} />
      </Routes>
    </DemoBrowser>
  );
}

export default KeepStateDemo;
