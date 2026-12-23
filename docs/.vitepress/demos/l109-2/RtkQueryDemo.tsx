import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import NetworkLog from "./NetworkLog";
import {
  shopApi,
  useCreateProductMutation,
  useDeleteProductMutation,
  useGetProductsQuery,
} from "./shopApi";

const store = configureStore({
  reducer: { [shopApi.reducerPath]: shopApi.reducer },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(shopApi.middleware),
});

function Products() {
  const { data: products, isLoading, isError } = useGetProductsQuery();
  const [createProduct, { isLoading: isCreating, isError: hasFailed }] =
    useCreateProductMutation();
  const [deleteProduct] = useDeleteProductMutation();

  if (isLoading) return <p>Loading...</p>;
  if (isError) return <p role="alert">The products could not be loaded.</p>;

  return (
    <>
      <ul>
        {products?.map((product) => (
          <li key={product.id}>
            {product.name}{" "}
            <button onClick={() => deleteProduct(product.id)}>Delete {product.name}</button>
          </li>
        ))}
      </ul>
      <button
        disabled={isCreating}
        onClick={() => createProduct({ name: "Lamp", price: 40 })}
      >
        {isCreating ? "Saving..." : "Add a lamp"}
      </button>
      {hasFailed && <p role="alert">The lamp could not be added. Does it exist already?</p>}
    </>
  );
}

function RtkQueryDemo() {
  return (
    <Provider store={store}>
      <Products />
      <NetworkLog />
    </Provider>
  );
}

export default RtkQueryDemo;
