import type { CSSProperties } from "react";
import "./shop.css";

const categories = ["All", "Lamps", "Desks", "Chairs", "Shelves"];
const products = [
  { name: "Desk lamp", price: 40, from: "#fde68a", to: "#f59e0b" },
  { name: "Oak desk", price: 320, from: "#d6d3d1", to: "#78716c" },
  { name: "Office chair", price: 180, from: "#99f6e4", to: "#0f766e" },
  { name: "Wall shelf", price: 60, from: "#bfdbfe", to: "#1d4ed8" },
];

function ShopPage() {
  return (
    <div className="shop">
      <header>
        <h1>Furniture for your office</h1>
        <a href="#cart">Cart (2)</a>
      </header>
      <div className="layout">
        <div className="filters" role="group" aria-label="Category">
          {categories.map((category) => (
            <button key={category}>{category}</button>
          ))}
        </div>
        <ul className="cards">
          {products.map(({ name, price, from, to }) => (
            <li key={name}>
              <div
                className="picture"
                style={{ "--from": from, "--to": to } as CSSProperties}
              />
              <p>
                <strong>{name}</strong>
                <br />€{price}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default ShopPage;
