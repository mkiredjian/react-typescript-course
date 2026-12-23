import { useShallow } from "zustand/react/shallow";
import { useSettingsStore } from "./settingsStore";

function Panel() {
  const { theme, fontSize, setTheme, changeFontSize, reset } = useSettingsStore(
    useShallow((state) => ({
      theme: state.theme,
      fontSize: state.fontSize,
      setTheme: state.setTheme,
      changeFontSize: state.changeFontSize,
      reset: state.reset,
    })),
  );

  return (
    <div className="card">
      <button
        aria-pressed={theme === "dark"}
        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
      >
        Dark mode
      </button>
      <button onClick={() => changeFontSize(-2)}>A−</button>
      <button onClick={() => changeFontSize(2)}>A+</button> {fontSize} px{" "}
      <button onClick={reset}>Reset</button>
    </div>
  );
}

function Preview() {
  const isDark = useSettingsStore((state) => state.theme === "dark");
  const fontSize = useSettingsStore((state) => state.fontSize);

  return (
    <p
      style={{
        padding: 16,
        fontSize,
        background: isDark ? "#1b1b1f" : "#ffffff",
        color: isDark ? "#f5f5f5" : "#1b1b1f",
      }}
    >
      This text uses your settings.
    </p>
  );
}

function SettingsDemo() {
  const isPanelOpen = useSettingsStore((state) => state.isPanelOpen);
  const togglePanel = useSettingsStore((state) => state.togglePanel);

  return (
    <>
      <button onClick={togglePanel}>{isPanelOpen ? "Hide" : "Show"} settings</button>
      {isPanelOpen && <Panel />}
      <Preview />
    </>
  );
}

export default SettingsDemo;
