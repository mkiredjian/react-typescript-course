import { Suspense, useEffect, useRef } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router";
import { selectCount, useCartStore } from "../features/cart/cartStore";

function Layout() {
  const count = useCartStore(selectCount);
  const { pathname } = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const lastPath = useRef(pathname);

  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    window.scrollTo(0, 0);
    mainRef.current?.focus();
  }, [pathname]);

  return (
    <div className="mx-auto max-w-5xl">
      <header className="mb-6 flex items-center gap-6 border-b border-line pb-3">
        <Link to="/products" className="text-lg font-bold">
          Home &amp; Desk
        </Link>
        <nav aria-label="Main" className="ml-auto flex items-center gap-4">
          <NavLink to="/products" className="py-2 aria-[current=page]:font-bold">
            Products
          </NavLink>
          <NavLink to="/cart" className="py-2 aria-[current=page]:font-bold">
            Cart{" "}
            <span className="rounded-full bg-brand px-2 py-0.5 text-sm text-white">{count}</span>
          </NavLink>
        </nav>
      </header>
      <main ref={mainRef} tabIndex={-1} className="outline-none">
        <Suspense key={pathname} fallback={<p>Loading the page...</p>}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
}

export default Layout;
