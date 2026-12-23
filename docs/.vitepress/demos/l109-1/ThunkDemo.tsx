import { configureStore } from "@reduxjs/toolkit";
import { Provider, useDispatch, useSelector } from "react-redux";
import NetworkLog from "./NetworkLog";
import productsReducer, { loadProducts } from "./productsSlice";

const store = configureStore({ reducer: { products: productsReducer } });
const useAppDispatch = useDispatch.withTypes<typeof store.dispatch>();
const useAppSelector = useSelector.withTypes<ReturnType<typeof store.getState>>();

function Products() {
  const products = useAppSelector((state) => state.products);
  const dispatch = useAppDispatch();

  return (
    <>
      <button
        disabled={products.status === "loading"}
        onClick={() => dispatch(loadProducts())}
      >
        {products.status === "loading" ? "Loading..." : "Load products"}
      </button>
      {products.status === "failed" && <p role="alert">{products.message}</p>}
      <ul>
        {products.items.map((product) => (
          <li key={product.id}>{product.name}</li>
        ))}
      </ul>
    </>
  );
}

function ThunkDemo() {
  return (
    <Provider store={store}>
      <Products />
      <NetworkLog />
    </Provider>
  );
}

export default ThunkDemo;
