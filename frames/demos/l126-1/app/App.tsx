import { lazy } from "react";
import { Link, Navigate, Route, Routes } from "react-router";
import CartPage from "../features/cart/CartPage";
import ProductPage from "../features/products/ProductPage";
import ProductsPage from "../features/products/ProductsPage";
import Layout from "./Layout";

const CheckoutPage = lazy(() => import("../features/checkout/CheckoutPage"));
const OrderDonePage = lazy(() => import("../features/checkout/OrderDonePage"));

function NotFoundPage() {
  return (
    <p role="alert">
      This page doesn't exist.{" "}
      <Link to="/products" className="text-brand underline">
        See all products
      </Link>
    </p>
  );
}

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Navigate to="/products" replace />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/products/:slug" element={<ProductPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/order-done" element={<OrderDonePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

export default App;
