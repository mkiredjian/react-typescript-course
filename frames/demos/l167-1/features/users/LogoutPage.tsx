import { useEffect } from "react";
import { Link, Navigate } from "react-router";
import { useLogout } from "./useAuth";

function LogoutPage() {
  const { mutate: logout, isSuccess, isError } = useLogout();

  useEffect(() => {
    logout();
  }, [logout]);

  if (isSuccess) return <Navigate to="/login" replace />;
  if (!isError) return <p className="p-6">Logging out...</p>;

  return (
    <p role="alert" className="p-6">
      You are still logged in, because the server can't be reached. <Link to="/">Back</Link>
    </p>
  );
}

export default LogoutPage;
