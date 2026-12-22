import { CartProvider, useCart, useCartDispatch } from "./cart";

const products = [
  { id: 1, name: "Laptop", price: 900 },
  { id: 2, name: "Mouse", price: 20 },
  { id: 3, name: "Desk", price: 300 },
];

function Header() {
  const { count } = useCart();
  return (
    <header className="row">
      <strong>My shop</strong>
      <span>🛒 {count}</span>
    </header>
  );
}

function ProductList() {
  const dispatch = useCartDispatch();
  return (
    <div>
      {products.map((product) => (
        <button key={product.id} onClick={() => dispatch({ type: "added", product })}>
          {product.name}, ${product.price}
        </button>
      ))}
    </div>
  );
}

function CartView() {
  const { items, total } = useCart();
  const dispatch = useCartDispatch();

  if (items.length === 0) return <p>Your cart is empty.</p>;

  return (
    <div className="card">
      {items.map((item) => (
        <p key={item.id}>
          {item.quantity} × {item.name}{" "}
          <button onClick={() => dispatch({ type: "removed", id: item.id })}>
            Remove {item.name}
          </button>
        </p>
      ))}
      <p>
        Total: ${total}{" "}
        <button onClick={() => dispatch({ type: "cleared" })}>Empty cart</button>
      </p>
    </div>
  );
}

function ShopDemo() {
  return (
    <CartProvider>
      <Header />
      <ProductList />
      <CartView />
    </CartProvider>
  );
}

export default ShopDemo;
