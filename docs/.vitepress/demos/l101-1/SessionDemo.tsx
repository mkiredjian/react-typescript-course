import type { SubmitEvent } from "react";
import { QueryClientProvider, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, Navigate, Outlet, Route, Routes, useLocation } from "react-router";
import DemoBrowser from "./DemoBrowser";
import NetworkLog from "./NetworkLog";
import { createQueryClient, meQuery, useLogin, useLogout } from "./auth";
import { request } from "./http";

const queryClient = createQueryClient();

function RequireAuth() {
  const { data: user, isPending, isError } = useQuery(meQuery);
  const location = useLocation();

  if (isPending) return <p>One moment...</p>;
  if (isError) return <p role="alert">The server can't be reached.</p>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

function LoginPage() {
  const { data: user } = useQuery(meQuery);
  const loginMutation = useLogin();
  const from: unknown = useLocation().state?.from;

  if (user) return <Navigate to={typeof from === "string" ? from : "/"} replace />;

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = String(new FormData(event.currentTarget).get("password"));
    loginMutation.mutate({ email: "anna@example.com", password });
  }

  return (
    <form onSubmit={handleSubmit}>
      <h3>Login as Anna</h3>
      <label>
        Password (demo) <input name="password" type="password" />
      </label>
      <button disabled={loginMutation.isPending}>
        {loginMutation.isPending ? "Please wait..." : "Log in"}
      </button>
      {loginMutation.isError && <p role="alert">{loginMutation.error.message}</p>}
    </form>
  );
}

function OrdersPage() {
  const queryClient = useQueryClient();
  const { data: orders, isPending, isError } = useQuery({
    queryKey: ["orders"],
    queryFn: () => request<{ id: number; total: number }[]>("/api/orders"),
  });

  function loadThreeThings() {
    queryClient.invalidateQueries({ queryKey: ["orders"] });
    request("/api/me").catch(() => {});
    request("/api/me").catch(() => {});
  }

  return (
    <>
      <h3>My orders</h3>
      {isPending && <p>Loading...</p>}
      {isError && <p role="alert">Your orders could not be loaded.</p>}
      {orders?.map((order) => (
        <p key={order.id}>
          Order {order.id}: €{order.total}
        </p>
      ))}
      <button onClick={loadThreeThings}>Send three requests at once</button>
    </>
  );
}

function Header() {
  const { data: user } = useQuery(meQuery);
  const logoutMutation = useLogout();
  return (
    <nav>
      <Link to="/">Home</Link> <Link to="/orders">My orders</Link>{" "}
      {user && <button onClick={() => logoutMutation.mutate()}>Log out {user.name}</button>}
    </nav>
  );
}

function SessionDemo() {
  return (
    <QueryClientProvider client={queryClient}>
      <DemoBrowser>
        <Header />
        <Routes>
          <Route path="/" element={<p>Welcome!</p>} />
          <Route path="/login" element={<LoginPage />} />
          <Route element={<RequireAuth />}>
            <Route path="/orders" element={<OrdersPage />} />
          </Route>
        </Routes>
        <NetworkLog />
      </DemoBrowser>
    </QueryClientProvider>
  );
}

export default SessionDemo;
