import { Form, Link, redirect, useActionData, useLoaderData, useNavigation } from "react-router";
import type { ActionFunctionArgs } from "react-router";
import { fetchProducts, saveProduct } from "./api";

export async function productsLoader() {
  return { products: await fetchProducts() };
}

export async function productsAction({ request }: ActionFunctionArgs) {
  const form = await request.formData();
  const name = String(form.get("name")).trim();
  const price = Number(form.get("price"));

  if (name === "") return { error: "Please enter a name" };
  if (!(price > 0)) return { error: "The price must be greater than 0" };

  const product = await saveProduct(name, price);
  return redirect(`/products/${product.id}`);
}

export function ProductsPage() {
  const { products } = useLoaderData<typeof productsLoader>();
  const result = useActionData<typeof productsAction>();
  const navigation = useNavigation();
  const isSaving = navigation.formMethod === "POST";

  return (
    <>
      <h3>Products</h3>
      <ul>
        {products.map((product) => (
          <li key={product.id}>
            <Link to={`/products/${product.id}`}>{product.name}</Link>
          </li>
        ))}
        <li>
          <Link to="/products/99">A product that doesn't exist</Link>
        </li>
      </ul>
      <Form method="post">
        <input name="name" aria-label="Name" placeholder="Name" />
        <input name="price" aria-label="Price" placeholder="Price" size={6} />
        <button disabled={isSaving}>{isSaving ? "Saving..." : "Add"}</button>
        {result && <p className="error">{result.error}</p>}
      </Form>
    </>
  );
}
