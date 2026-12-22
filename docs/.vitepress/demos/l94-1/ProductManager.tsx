import { useEffect, useState } from "react";
import NetworkLog from "./NetworkLog";
import NewProductForm from "./NewProductForm";
import { deleteProduct, fetchProducts } from "./api";
import type { Product } from "./api";

function ProductManager() {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetchProducts(controller.signal)
      .then(setProducts)
      .catch(() => {
        if (!controller.signal.aborted) setMessage("The products could not be loaded.");
      });
    return () => controller.abort();
  }, []);

  function handleCreated(product: Product) {
    setProducts((previous) => [...(previous ?? []), product]);
    setMessage(`${product.name} was added.`);
  }

  async function handleDelete(product: Product) {
    setDeletingId(product.id);
    try {
      await deleteProduct(product.id);
      setProducts((previous) => previous?.filter((item) => item.id !== product.id) ?? null);
      setMessage(`${product.name} was deleted.`);
    } catch {
      setMessage(`${product.name} could not be deleted.`);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <>
      {products === null ? (
        <p>Loading...</p>
      ) : (
        <ul>
          {products.map((product) => (
            <li key={product.id}>
              {product.name}: €{product.price}{" "}
              <button
                aria-label={`Delete ${product.name}`}
                disabled={deletingId === product.id}
                onClick={() => handleDelete(product)}
              >
                {deletingId === product.id ? "Deleting..." : "Delete"}
              </button>
            </li>
          ))}
        </ul>
      )}
      <p role="status">{message}</p>
      <NewProductForm onCreated={handleCreated} />
      <NetworkLog />
    </>
  );
}

export default ProductManager;
