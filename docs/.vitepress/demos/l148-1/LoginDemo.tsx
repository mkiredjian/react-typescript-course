import { useRef, useState } from "react";
import LoginForm from "./LoginForm";

function LoginDemo() {
  const [user, setUser] = useState("");
  const attemptsRef = useRef(0);

  async function login(email: string, password: string) {
    await new Promise((resolve) => setTimeout(resolve, 500));
    attemptsRef.current += 1;
    if (attemptsRef.current > 3) return "too-many";
    if (email !== "anna@example.com" || password !== "demo") return "wrong";
    setUser(email);
    return "ok";
  }

  return user ? <p role="status">Welcome, {user}!</p> : <LoginForm onLogin={login} />;
}

export default LoginDemo;
