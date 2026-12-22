import { useState } from "react";
import { NavLink, Outlet, Route, Routes } from "react-router";
import DemoBrowser from "./DemoBrowser";

function MainLayout() {
  const [search, setSearch] = useState("");

  return (
    <>
      <header>
        <nav aria-label="Main">
          <NavLink to="/">Home</NavLink>
          <NavLink to="/settings">Settings</NavLink>
        </nav>
        <label>
          Search <input value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>
      </header>
      <main className="card">
        <Outlet />
      </main>
    </>
  );
}

function SettingsLayout() {
  return (
    <>
      <h3>Settings</h3>
      <nav aria-label="Settings">
        <NavLink to="." end>
          Profile
        </NavLink>
        <NavLink to="password">Password</NavLink>
      </nav>
      <Outlet />
    </>
  );
}

function LayoutDemo() {
  return (
    <DemoBrowser>
      <Routes>
        <Route path="/" element={<MainLayout />}>
          <Route index element={<p>Welcome!</p>} />
          <Route path="settings" element={<SettingsLayout />}>
            <Route index element={<p>Your name: Anna</p>} />
            <Route path="password" element={<p>Change your password here.</p>} />
          </Route>
          <Route path="*" element={<p>Page not found</p>} />
        </Route>
      </Routes>
    </DemoBrowser>
  );
}

export default LayoutDemo;
