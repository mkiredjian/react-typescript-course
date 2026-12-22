import { NavLink, Outlet } from "react-router";
import { useAuth } from "./auth";

function Layout() {
  const { userName, logout } = useAuth();

  return (
    <>
      <header className="row">
        <nav className="menu" aria-label="Main">
          <NavLink to="/courses">Courses</NavLink>
          <NavLink to="/my-courses">My courses</NavLink>
        </nav>
        {userName ? (
          <button onClick={logout}>Log out {userName}</button>
        ) : (
          <NavLink to="/login">Login</NavLink>
        )}
      </header>
      <main>
        <Outlet />
      </main>
    </>
  );
}

export default Layout;
