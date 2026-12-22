import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "./auth";
import type { User } from "./auth";

function RequireAuth({ role }: { role?: User["role"] }) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    const from = location.pathname + location.search;
    return <Navigate to="/login" replace state={{ from }} />;
  }

  if (role && user.role !== role) {
    return <p role="alert">You don't have access to this page.</p>;
  }

  return <Outlet />;
}

export default RequireAuth;
