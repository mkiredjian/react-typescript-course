import { Route, Routes } from "react-router";
import { LoginPage, LogoutPage, RequirePermission, RequireUser } from "../features/users";
import Layout from "./Layout";

function App() {
  return (
    <Routes>
      <Route path="login" element={<LoginPage />} />
      <Route path="logout" element={<LogoutPage />} />
      <Route element={<RequireUser />}>
        <Route element={<Layout />}>
          <Route index element={<h1 className="text-2xl font-bold">Overview</h1>} />
          <Route path="customers" element={<h1 className="text-2xl font-bold">Customers</h1>} />
          <Route element={<RequirePermission permission="team:manage" />}>
            <Route path="team" element={<h1 className="text-2xl font-bold">Team</h1>} />
          </Route>
          <Route path="*" element={<p>This page doesn't exist.</p>} />
        </Route>
      </Route>
    </Routes>
  );
}

export default App;
