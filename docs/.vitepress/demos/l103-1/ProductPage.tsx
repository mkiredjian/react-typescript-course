import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router";
import { ApiError } from "./http";
import { productQuery, useDeleteProduct } from "./products";

function ProductPage() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const { data: product, isPending, error } = useQuery({
    ...productQuery(id),
    retry: (count, problem) => !(problem instanceof ApiError) && count < 3,
  });
  const deleteMutation = useDeleteProduct();

  if (isPending) return <p>Loading...</p>;
  if (!product) {
    const isMissing = error instanceof ApiError && error.status === 404;
    return (
      <p role="alert">
        {isMissing ? "This product doesn't exist." : "The product could not be loaded."}{" "}
        <Link to="/products">All products</Link>
      </p>
    );
  }

  function handleDelete() {
    deleteMutation.mutate(id, {
      onSuccess: () => navigate("/products", { replace: true }),
    });
  }

  return (
    <article>
      <h3>{product.name}</h3>
      <p>€{product.price}</p>
      <button disabled={deleteMutation.isPending} onClick={handleDelete}>
        {deleteMutation.isPending ? "Deleting..." : "Delete"}
      </button>
      {deleteMutation.isError && <p role="alert">{deleteMutation.error.message}</p>}
    </article>
  );
}

export default ProductPage;
