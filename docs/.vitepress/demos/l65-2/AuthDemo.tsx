import { AuthProvider, useAuth } from "./auth";

function UserMenu() {
  const { user, logIn, logOut } = useAuth();

  if (user === null) {
    return <button onClick={() => logIn("Anna")}>Log in as Anna</button>;
  }

  return (
    <p>
      Hello, {user.name}! <button onClick={logOut}>Log out</button>
    </p>
  );
}

function OrdersPage() {
  const { user } = useAuth();
  return <p>{user ? `Orders of ${user.name}: none yet` : "Log in to see your orders."}</p>;
}

function AuthDemo() {
  return (
    <AuthProvider>
      <UserMenu />
      <OrdersPage />
    </AuthProvider>
  );
}

export default AuthDemo;
