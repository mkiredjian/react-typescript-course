import { Link, Outlet } from "react-router";
import { useUser } from "../features/auth";
import Toaster from "../ui/Toaster";

function Layout() {
  const user = useUser();

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-b border-line bg-white px-4 py-3">
        <Link to="/" className="text-lg font-bold">
          Teamboard
        </Link>
        <p>
          {user.name}{" "}
          <Link to="/logout" className="ml-2 underline">
            Log out
          </Link>
        </p>
      </header>
      <main className="mx-auto max-w-6xl p-4">
        <Outlet />
      </main>
      <Toaster />
    </>
  );
}

export default Layout;
