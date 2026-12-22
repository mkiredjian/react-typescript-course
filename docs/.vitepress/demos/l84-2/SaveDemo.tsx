import { useState } from "react";
import type { SubmitEvent } from "react";
import { Link, Route, Routes, useLocation, useNavigate } from "react-router";
import DemoBrowser from "./DemoBrowser";

function ProductsPage() {
  const location = useLocation();
  const message: unknown = location.state?.message;

  return (
    <>
      <h3>Products</h3>
      {typeof message === "string" && <p role="status">✅ {message}</p>}
      <Link to="/products/new">Add a product</Link>
    </>
  );
}

function NewProductPage() {
  const navigate = useNavigate();
  const [name, setName] = useState("");

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    navigate("/products", {
      replace: true,
      state: { message: `${name} was saved` },
    });
  }

  return (
    <form onSubmit={handleSubmit}>
      <h3>New product</h3>
      <label>
        Name{" "}
        <input required value={name} onChange={(event) => setName(event.target.value)} />
      </label>
      <button>Save</button>
      <button type="button" onClick={() => navigate(-1)}>
        Cancel
      </button>
    </form>
  );
}

function SaveDemo() {
  return (
    <DemoBrowser start="/products">
      <Routes>
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/products/new" element={<NewProductPage />} />
      </Routes>
    </DemoBrowser>
  );
}

export default SaveDemo;
