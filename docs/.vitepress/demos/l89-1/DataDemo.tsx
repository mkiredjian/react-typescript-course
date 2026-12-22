import { Outlet, createMemoryRouter, useNavigation } from "react-router";
import { RouterProvider } from "react-router/dom";
import AddressBar from "./AddressBar";
import { ProductError, ProductPage, productLoader } from "./ProductPage";
import { ProductsPage, productsAction, productsLoader } from "./ProductsPage";

function Layout() {
  const navigation = useNavigation();
  const isLoading = navigation.state !== "idle";

  return (
    <>
      <AddressBar />
      <p className="hint">Router: {navigation.state}</p>
      <div style={{ opacity: isLoading ? 0.5 : 1 }}>
        <Outlet />
      </div>
    </>
  );
}

const router = createMemoryRouter(
  [
    {
      path: "/",
      element: <Layout />,
      hydrateFallbackElement: <p>Loading the app...</p>,
      children: [
        {
          path: "products",
          loader: productsLoader,
          action: productsAction,
          element: <ProductsPage />,
        },
        {
          path: "products/:productId",
          loader: productLoader,
          element: <ProductPage />,
          errorElement: <ProductError />,
        },
      ],
    },
  ],
  { initialEntries: ["/products"] },
);

function DataDemo() {
  return <RouterProvider router={router} />;
}

export default DataDemo;
