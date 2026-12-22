import { Suspense, lazy } from "react";
import { NavLink, Outlet, Route, Routes, useLocation } from "react-router";
import DemoBrowser from "./DemoBrowser";
import { usePageFocus } from "./usePageFocus";

const ReportPage = lazy(async () => {
  await new Promise((resolve) => setTimeout(resolve, 800)); // only for the demo
  return import("./ReportPage");
});

function Layout() {
  const mainRef = usePageFocus();
  const { pathname } = useLocation();

  return (
    <>
      <nav>
        <NavLink to="/">Home</NavLink> <NavLink to="/report">Report</NavLink>
      </nav>
      <main ref={mainRef} tabIndex={-1} className="card">
        <Suspense key={pathname} fallback={<p>Loading the page...</p>}>
          <Outlet />
        </Suspense>
      </main>
    </>
  );
}

function LazyDemo() {
  return (
    <DemoBrowser>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<h3>Home</h3>} />
          <Route path="/report" element={<ReportPage />} />
        </Route>
      </Routes>
    </DemoBrowser>
  );
}

export default LazyDemo;
