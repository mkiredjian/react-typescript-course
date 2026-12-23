import { selectCount, useCartStore } from "./cartStore";

const products = [
  { id: 1, name: "Laptop", price: 900 },
  { id: 2, name: "Mouse", price: 20 },
  { id: 3, name: "Desk", price: 300 },
];

function Header() {
  const count = useCartStore(selectCount);
  return (
    <header className="row">
      <strong>My shop</strong>
      <span>🛒 {count}</span>
    </header>
  );
}

function ProductList() {
  const addProduct = useCartStore((state) => state.addProduct);
  return (
    <div>
      {products.map((product) => (
        <button key={product.id} onClick={() => addProduct(product)}>
          {product.name}, ${product.price}
        </button>
      ))}
    </div>
  );
}

function CartView() {
  const items = useCartStore((state) => state.items);
  const removeItem = useCartStore((state) => state.removeItem);
  const clear = useCartStore((state) => state.clear);

  if (items.length === 0) return <p>Your cart is empty.</p>;

  return (
    <div className="card">
      {items.map((item) => (
        <p key={item.id}>
          {item.quantity} × {item.name}{" "}
          <button onClick={() => removeItem(item.id)}>Remove {item.name}</button>
        </p>
      ))}
      <button onClick={clear}>Empty cart</button>
    </div>
  );
}

function ZustandShop() {
  return (
    <>
      <Header />
      <ProductList />
      <CartView />
    </>
  );
}

export default ZustandShop;
