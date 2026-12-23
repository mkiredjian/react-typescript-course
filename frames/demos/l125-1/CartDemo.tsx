import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, NavLink, Route, Routes } from "react-router";
import CartPage from "./features/cart/CartPage";
import { selectCount, useCartStore } from "./features/cart/cartStore";
import ProductPage from "./features/products/ProductPage";
import "./index.css";

const queryClient = new QueryClient();

function Menu() {
  const count = useCartStore(selectCount);
  return (
    <nav className="mb-6 flex gap-4 border-b border-line pb-3">
      <NavLink to="/products/oak-desk-lamp">Desk lamp</NavLink>
      <NavLink to="/products/oak-table">Oak table</NavLink>
      <NavLink to="/products/nothing">Wrong address</NavLink>
      <NavLink to="/cart" className="ml-auto font-semibold">
        Cart ({count})
      </NavLink>
    </nav>
  );
}

function CartDemo() {
  return (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={["/products/oak-desk-lamp"]}>
        <Menu />
        <Routes>
          <Route path="/products/:slug" element={<ProductPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="*" element={<p>This page comes in Lesson 126.</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

export default CartDemo;
