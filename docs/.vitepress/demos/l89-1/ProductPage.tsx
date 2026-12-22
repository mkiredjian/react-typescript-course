import { Link, data, isRouteErrorResponse, useLoaderData, useRouteError } from "react-router";
import type { LoaderFunctionArgs } from "react-router";
import { fetchProduct } from "./api";

export async function productLoader({ params }: LoaderFunctionArgs) {
  const product = await fetchProduct(Number(params.productId));
  if (!product) throw data("This product doesn't exist", { status: 404 });
  return { product };
}

export function ProductPage() {
  const { product } = useLoaderData<typeof productLoader>();
  return (
    <>
      <h3>{product.name}</h3>
      <p>€{product.price}</p>
      <Link to="/products">All products</Link>
    </>
  );
}

export function ProductError() {
  const error = useRouteError();
  const message = isRouteErrorResponse(error) ? String(error.data) : "Something went wrong";
  return (
    <p role="alert">
      {message}. <Link to="/products">All products</Link>
    </p>
  );
}
