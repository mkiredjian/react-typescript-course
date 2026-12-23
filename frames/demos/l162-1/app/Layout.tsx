import { NavLink, Outlet } from "react-router";
import { useLoanCount } from "../features/loans";

function Layout() {
  const loanCount = useLoanCount();

  return (
    <>
      <nav aria-label="Main menu">
        <NavLink to="/" end>
          Books
        </NavLink>
        <NavLink to="/loans">My loans ({loanCount})</NavLink>
        <NavLink to="/wishes">Wish list</NavLink>
      </nav>
      <main>
        <Outlet />
      </main>
    </>
  );
}

export default Layout;
