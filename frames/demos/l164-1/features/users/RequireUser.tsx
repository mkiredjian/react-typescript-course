import { createContext, use } from "react";
import { useQuery } from "@tanstack/react-query";
import { Navigate, Outlet, useLocation } from "react-router";
import Button from "../../ui/Button";
import { meQuery } from "./useAuth";
import { can } from "./user";
import type { Permission, User } from "./user";

const UserContext = createContext<User | null>(null);

/** Everything below this route has a user. */
export function RequireUser() {
  const { data: user, isError, refetch } = useQuery(meQuery);
  const location = useLocation();

  if (isError) {
    return (
      <div role="alert" className="p-6">
        <p className="mb-3">The server can't be reached.</p>
        <Button onClick={() => refetch()}>Try again</Button>
      </div>
    );
  }
  if (user === undefined) return <p className="p-6">Loading...</p>;
  if (user === null) return <Navigate to="/login" replace state={{ from: location }} />;

  return (
    <UserContext value={user}>
      <Outlet />
    </UserContext>
  );
}

// oxlint-disable-next-line react/only-export-components -- belongs to RequireUser
export function useUser(): User {
  const user = use(UserContext);
  if (!user) throw new Error("useUser needs <RequireUser>");
  return user;
}

export function RequirePermission({ permission }: { permission: Permission }) {
  if (can(useUser(), permission)) return <Outlet />;
  return <p role="alert">You have no access to this page. Please ask an admin.</p>;
}
