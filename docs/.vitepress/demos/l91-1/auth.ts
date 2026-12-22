import { createContext, use } from "react";

export type Auth = {
  userName: string | null;
  login: (name: string) => void;
  logout: () => void;
};

export const AuthContext = createContext<Auth | null>(null);

export function useAuth(): Auth {
  const auth = use(AuthContext);
  if (!auth) throw new Error("useAuth needs an AuthProvider");
  return auth;
}
