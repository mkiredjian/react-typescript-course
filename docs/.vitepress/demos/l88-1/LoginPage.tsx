import { Navigate, useLocation } from "react-router";
import { useAuth } from "./auth";

function LoginPage() {
  const { user, login } = useAuth();
  const location = useLocation();
  const from: unknown = location.state?.from;
  const target = typeof from === "string" ? from : "/";

  if (user) return <Navigate to={target} replace />;

  return (
    <>
      <h3>Login</h3>
      <p className="hint">After the login you go to: {target}</p>
      <button onClick={() => login({ name: "Anna", role: "customer" })}>
        Log in as Anna (customer)
      </button>
      <button onClick={() => login({ name: "Ben", role: "admin" })}>
        Log in as Ben (admin)
      </button>
    </>
  );
}

export default LoginPage;
