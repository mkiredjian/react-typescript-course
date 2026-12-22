import { NavLink, Route, Routes } from "react-router";
import DemoBrowser from "./DemoBrowser";

function MenuDemo() {
  return (
    <DemoBrowser start="/products">
      <nav className="menu">
        <NavLink to="/">Home</NavLink>
        <NavLink to="/products" end>
          Products
        </NavLink>
        <NavLink to="/products/new">New product</NavLink>
      </nav>
      <Routes>
        <Route path="/" element={<h3>Home</h3>} />
        <Route path="/products" element={<h3>All products</h3>} />
        <Route path="/products/new" element={<h3>Add a product</h3>} />
      </Routes>
    </DemoBrowser>
  );
}

export default MenuDemo;
