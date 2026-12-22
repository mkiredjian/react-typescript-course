import { useEffect, useState } from "react";
import NetworkLog from "./NetworkLog";
import { ApiError } from "./http";
import { fetchProduct, fetchProducts } from "./api";
import type { Product } from "./api";

type State =
  | { status: "loading" }
  | { status: "success"; products: Product[] }
  | { status: "error"; message: string };

function getMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.status >= 500 ? "The server has a problem. Please try later." : error.message;
  }
  if (error instanceof TypeError) return "No connection. Please check your internet.";
  return "Something went wrong.";
}

function Products() {
  const [state, setState] = useState<State>({ status: "loading" });
  const [note, setNote] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    fetchProducts(controller.signal)
      .then((products) => setState({ status: "success", products }))
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setState({ status: "error", message: getMessage(error) });
        }
      });

    return () => controller.abort();
  }, []);

  async function openMissingProduct() {
    try {
      await fetchProduct(99);
    } catch (error) {
      setNote(getMessage(error));
    }
  }

  if (state.status === "loading") return <p>Loading...</p>;
  if (state.status === "error") return <p role="alert">{state.message}</p>;

  return (
    <>
      <ul>
        {state.products.map((product) => (
          <li key={product.id}>
            {product.name}: €{product.price}
          </li>
        ))}
      </ul>
      <button onClick={openMissingProduct}>Open product 99</button> {note}
    </>
  );
}

function ProductList() {
  const [attempt, setAttempt] = useState(1);

  return (
    <>
      <Products key={attempt} />
      <button onClick={() => setAttempt(attempt + 1)}>Load again</button>
      <NetworkLog />
    </>
  );
}

export default ProductList;
