import { Link, Route, Routes, useSearchParams } from "react-router";
import DemoBrowser from "./DemoBrowser";

type Product = { id: number; name: string; category: string; price: number };

const products: Product[] = [
  { id: 1, name: "Laptop", category: "tech", price: 900 },
  { id: 2, name: "Mouse", category: "tech", price: 20 },
  { id: 3, name: "Desk", category: "office", price: 250 },
  { id: 4, name: "Lamp", category: "office", price: 40 },
];

type Sort = "name" | "price";

function parseSort(text: string | null): Sort {
  return text === "price" ? "price" : "name";
}

function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const category = searchParams.get("category") ?? "";
  const sort = parseSort(searchParams.get("sort"));

  const visible = products
    .filter((product) => category === "" || product.category === category)
    .toSorted((a, b) => (sort === "price" ? a.price - b.price : a.name.localeCompare(b.name)));

  function updateParam(name: string, value: string) {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      if (value === "") next.delete(name);
      else next.set(name, value);
      return next;
    });
  }

  return (
    <>
      <label>
        Category{" "}
        <select
          value={category}
          onChange={(event) => updateParam("category", event.target.value)}
        >
          <option value="">All</option>
          <option value="tech">Tech</option>
          <option value="office">Office</option>
        </select>
      </label>{" "}
      <label>
        Sort by{" "}
        <select value={sort} onChange={(event) => updateParam("sort", event.target.value)}>
          <option value="name">Name</option>
          <option value="price">Price</option>
        </select>
      </label>
      <ul>
        {visible.map((product) => (
          <li key={product.id}>
            {product.name}: €{product.price}
          </li>
        ))}
      </ul>
      {visible.length === 0 && <p>No products in this category.</p>}
      <Link to="/products?category=office&sort=price">Office products by price</Link>
    </>
  );
}

function FilterDemo() {
  return (
    <DemoBrowser start="/products">
      <Routes>
        <Route path="/products" element={<ProductsPage />} />
      </Routes>
    </DemoBrowser>
  );
}

export default FilterDemo;
