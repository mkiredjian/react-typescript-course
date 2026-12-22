import { createContext, useContext, useState } from "react";

type Theme = "light" | "dark";

const ThemeContext = createContext<Theme>("light");

function ThemedButton() {
  const theme = useContext(ThemeContext);
  const style =
    theme === "dark"
      ? { background: "#222", color: "#fff" }
      : { background: "#fff", color: "#222" };

  return <button style={style}>I use the {theme} theme</button>;
}

function Panel() {
  return (
    <div className="card">
      <ThemedButton />
      <ThemedButton />
    </div>
  );
}

function ThemeDemo() {
  const [theme, setTheme] = useState<Theme>("light");

  return (
    <ThemeContext value={theme}>
      <button onClick={() => setTheme(theme === "light" ? "dark" : "light")}>
        Change theme
      </button>
      <Panel />
    </ThemeContext>
  );
}

export default ThemeDemo;
