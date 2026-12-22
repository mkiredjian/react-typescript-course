import { Link, Route, Routes } from "react-router";
import DemoBrowser from "./DemoBrowser";

function HomePage() {
  return <h3>Welcome to the shop</h3>;
}

function ProductsPage() {
  return (
    <>
      <h3>Products</h3>
      <p>Laptop, Mouse, Desk</p>
    </>
  );
}

function NotFoundPage() {
  return (
    <>
      <h3>Page not found</h3>
      <p>
        <Link to="/">Go to the home page</Link>
      </p>
    </>
  );
}

function FirstRoutes() {
  return (
    <DemoBrowser>
      <nav>
        <Link to="/">Home</Link> <Link to="/products">Products</Link>{" "}
        <Link to="/jobs">Jobs</Link>
      </nav>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </DemoBrowser>
  );
}

export default FirstRoutes;
