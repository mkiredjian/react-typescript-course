import { Link, Outlet, Route, Routes } from "react-router";
import AuthProvider from "./AuthProvider";
import DemoBrowser from "./DemoBrowser";
import LoginPage from "./LoginPage";
import RequireAuth from "./RequireAuth";
import { useAuth } from "./auth";

function Layout() {
  const { user, logout } = useAuth();
  return (
    <>
      <nav>
        <Link to="/">Home</Link> <Link to="/account?tab=orders">My orders</Link>{" "}
        <Link to="/admin">Admin</Link>{" "}
        {user ? (
          <button onClick={logout}>Log out {user.name}</button>
        ) : (
          <Link to="/login">Login</Link>
        )}
      </nav>
      <Outlet />
    </>
  );
}

function AuthDemo() {
  return (
    <AuthProvider>
      <DemoBrowser>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<p>Everybody can read this.</p>} />
            <Route path="/login" element={<LoginPage />} />

            <Route element={<RequireAuth />}>
              <Route path="/account" element={<p>Your orders</p>} />
            </Route>

            <Route element={<RequireAuth role="admin" />}>
              <Route path="/admin" element={<p>All users of the shop</p>} />
            </Route>
          </Route>
        </Routes>
      </DemoBrowser>
    </AuthProvider>
  );
}

export default AuthDemo;
