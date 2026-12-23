import { Suspense, lazy } from "react";
import { Route, Routes } from "react-router";
import { DashboardPage } from "../features/dashboard";
import { LoginPage, LogoutPage, RequirePermission, RequireUser, TeamPage } from "../features/users";
import Layout from "./Layout";

const CustomersRoute = lazy(() => import("./CustomersRoute"));

function App() {
  return (
    <Suspense fallback={<p className="p-6">Loading...</p>}>
      <Routes>
        <Route path="login" element={<LoginPage />} />
        <Route path="logout" element={<LogoutPage />} />
        <Route element={<RequireUser />}>
          <Route element={<Layout />}>
            <Route index element={<DashboardPage />} />
            <Route path="customers" element={<CustomersRoute />} />
            <Route element={<RequirePermission permission="team:manage" />}>
              <Route path="team" element={<TeamPage />} />
            </Route>
            <Route path="*" element={<p>This page doesn't exist.</p>} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  );
}

export default App;
