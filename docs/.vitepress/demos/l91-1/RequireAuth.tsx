import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "./auth";

function RequireAuth() {
  const { userName } = useAuth();
  const location = useLocation();

  if (userName === null) {
    return (
      <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
    );
  }
  return <Outlet />;
}

export default RequireAuth;
