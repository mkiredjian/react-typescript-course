import { useState } from "react";
import type { ReactNode } from "react";
import { AuthContext } from "./auth";

function AuthProvider({ children }: { children: ReactNode }) {
  const [userName, setUserName] = useState<string | null>(null);

  return (
    <AuthContext value={{ userName, login: setUserName, logout: () => setUserName(null) }}>
      {children}
    </AuthContext>
  );
}

export default AuthProvider;
