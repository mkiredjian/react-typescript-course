import { useToggle } from "./useToggle";

function ToggleDemo() {
  const [isMenuOpen, toggleMenu] = useToggle();
  const [isDark, toggleDark] = useToggle(true);

  return (
    <div>
      <button onClick={toggleMenu}>{isMenuOpen ? "Close" : "Open"} menu</button>
      <button onClick={toggleDark}>{isDark ? "🌙 Dark" : "☀️ Light"}</button>
      {isMenuOpen && <p>Home · Products · Contact</p>}
    </div>
  );
}

export default ToggleDemo;
