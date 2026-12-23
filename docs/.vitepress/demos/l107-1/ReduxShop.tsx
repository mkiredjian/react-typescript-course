import { Provider } from "react-redux";
import { cartCleared, itemRemoved, productAdded } from "./cartSlice";
import { useAppDispatch, useAppSelector } from "./hooks";
import { store } from "./store";

const products = [
  { id: 1, name: "Laptop", price: 900 },
  { id: 2, name: "Mouse", price: 20 },
  { id: 3, name: "Desk", price: 300 },
];

function Header() {
  const count = useAppSelector((state) =>
    state.cart.items.reduce((sum, item) => sum + item.quantity, 0),
  );
  return (
    <header className="row">
      <strong>My shop</strong>
      <span>🛒 {count}</span>
    </header>
  );
}

function ProductList() {
  const dispatch = useAppDispatch();
  return (
    <div>
      {products.map((product) => (
        <button key={product.id} onClick={() => dispatch(productAdded(product))}>
          {product.name}, ${product.price}
        </button>
      ))}
    </div>
  );
}

function CartView() {
  const items = useAppSelector((state) => state.cart.items);
  const dispatch = useAppDispatch();

  if (items.length === 0) return <p>Your cart is empty.</p>;

  return (
    <div className="card">
      {items.map((item) => (
        <p key={item.id}>
          {item.quantity} × {item.name}{" "}
          <button onClick={() => dispatch(itemRemoved(item.id))}>Remove {item.name}</button>
        </p>
      ))}
      <button onClick={() => dispatch(cartCleared())}>Empty cart</button>
    </div>
  );
}

function ReduxShop() {
  return (
    <Provider store={store}>
      <Header />
      <ProductList />
      <CartView />
    </Provider>
  );
}

export default ReduxShop;
