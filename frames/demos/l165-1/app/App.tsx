import { Suspense, lazy } from "react";
import { Route, Routes } from "react-router";
import { LoginPage, LogoutPage, RequirePermission, RequireUser } from "../features/users";
import Layout from "./Layout";

const CustomersPage = lazy(async () => {
  const { CustomersPage } = await import("../features/customers");
  return { default: CustomersPage };
});

function App() {
  return (
    <Suspense fallback={<p className="p-6">Loading...</p>}>
      <Routes>
        <Route path="login" element={<LoginPage />} />
        <Route path="logout" element={<LogoutPage />} />
        <Route element={<RequireUser />}>
          <Route element={<Layout />}>
            <Route index element={<h1 className="text-2xl font-bold">Overview</h1>} />
            <Route path="customers" element={<CustomersPage />} />
            <Route element={<RequirePermission permission="team:manage" />}>
              <Route path="team" element={<h1 className="text-2xl font-bold">Team</h1>} />
            </Route>
            <Route path="*" element={<p>This page doesn't exist.</p>} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  );
}

export default App;
