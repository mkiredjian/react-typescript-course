import { useState } from "react";
import type { ReactNode } from "react";
import { AuthContext } from "./auth";
import type { User } from "./auth";

function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  return (
    <AuthContext value={{ user, login: setUser, logout: () => setUser(null) }}>
      {children}
    </AuthContext>
  );
}

export default AuthProvider;
