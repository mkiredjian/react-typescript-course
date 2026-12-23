import { Provider } from "react-redux";
import { selectCartRows, selectCount, selectTotals } from "./selectors";
import { couponEntered, priceRaised, productAdded, productRemoved } from "./shopSlices";
import { store, useAppDispatch, useAppSelector } from "./store";

function Products() {
  const products = useAppSelector((state) => state.products);
  const count = useAppSelector(selectCount);
  const dispatch = useAppDispatch();

  return (
    <>
      {products.map((product) => (
        <button key={product.id} onClick={() => dispatch(productAdded(product.id))}>
          {product.name} ${product.price}
        </button>
      ))}{" "}
      🛒 {count}
      <p>
        <button onClick={() => dispatch(priceRaised({ id: 1, amount: 100 }))}>
          Raise the price of the laptop
        </button>
      </p>
    </>
  );
}

function Cart() {
  const rows = useAppSelector(selectCartRows);
  const { subtotal, discount, total } = useAppSelector(selectTotals);
  const percent = useAppSelector((state) => state.coupon.percent);
  const dispatch = useAppDispatch();

  return (
    <div className="card">
      {rows.length === 0 && <p>Your cart is empty.</p>}
      {rows.map((row) => (
        <p key={row.id}>
          {row.quantity} × {row.name} = ${row.sum}{" "}
          <button onClick={() => dispatch(productRemoved(row.id))}>Remove {row.name}</button>
        </p>
      ))}
      <label>
        Coupon{" "}
        <select
          value={percent}
          onChange={(event) => dispatch(couponEntered(Number(event.target.value)))}
        >
          <option value={0}>none</option>
          <option value={10}>10 %</option>
          <option value={25}>25 %</option>
        </select>
      </label>
      <p>
        Subtotal ${subtotal}, discount ${discount}, <strong>total ${total}</strong>
      </p>
    </div>
  );
}

function SelectorDemo() {
  return (
    <Provider store={store}>
      <Products />
      <Cart />
    </Provider>
  );
}

export default SelectorDemo;
