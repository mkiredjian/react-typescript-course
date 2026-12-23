import { Link, NavLink, Outlet } from "react-router";
import { can, useUser } from "../features/users";
import Toaster from "../ui/Toaster";

const linkStyles =
  "rounded-lg px-3 py-2 font-medium hover:bg-slate-200 aria-[current=page]:bg-brand aria-[current=page]:text-white";

function Layout() {
  const user = useUser();

  return (
    <div className="md:grid md:min-h-screen md:grid-cols-[14rem_1fr]">
      <header className="border-b border-line bg-white p-4 md:border-r md:border-b-0">
        <p className="mb-3 text-lg font-bold">Net Admin</p>
        <nav aria-label="Main menu" className="flex flex-wrap gap-1 md:flex-col">
          <NavLink to="/" end className={linkStyles}>
            Overview
          </NavLink>
          <NavLink to="/customers" className={linkStyles}>
            Customers
          </NavLink>
          {can(user, "team:manage") && (
            <NavLink to="/team" className={linkStyles}>
              Team
            </NavLink>
          )}
        </nav>
        <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-4 md:block">
          <p className="text-sm text-ink-soft md:mb-2">
            {user.name}
            <br />
            {user.role}
          </p>
          <Link to="/logout" className="font-medium underline">
            Log out
          </Link>
        </div>
      </header>
      <main className="min-w-0 p-4 md:p-8">
        <Outlet />
      </main>
      <Toaster />
    </div>
  );
}

export default Layout;
