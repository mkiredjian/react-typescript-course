import { Link, Route, Routes, useParams } from "react-router";
import DemoBrowser from "./DemoBrowser";
import { products } from "./products";

function ProductsPage() {
  return (
    <>
      <h3>Products</h3>
      <ul>
        {products.map((product) => (
          <li key={product.id}>
            <Link to={`/products/${product.id}`}>{product.name}</Link>
          </li>
        ))}
      </ul>
    </>
  );
}

function ProductPage() {
  const { productId } = useParams();
  const product = products.find((item) => item.id === Number(productId));

  if (!product) {
    return (
      <p role="alert">
        There is no product "{productId}". <Link to="/products">See all products</Link>
      </p>
    );
  }

  return (
    <article>
      <h3>{product.name}</h3>
      <p>€{product.price}</p>
      <Link to="/products">Back to all products</Link>
    </article>
  );
}

function ProductRoutes() {
  return (
    <DemoBrowser start="/products">
      <Routes>
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/products/:productId" element={<ProductPage />} />
      </Routes>
    </DemoBrowser>
  );
}

export default ProductRoutes;
