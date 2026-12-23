import { useEffect, useState } from "react";

export const themes = ["system", "light", "dark"] as const;
export type Theme = (typeof themes)[number];

const KEY = "course:theme";

function loadTheme(): Theme {
  try {
    const saved = localStorage.getItem(KEY);
    return themes.find((theme) => theme === saved) ?? "system";
  } catch {
    return "system";
  }
}

export function useTheme() {
  const [theme, setTheme] = useState(loadTheme);

  useEffect(() => {
    const systemIsDark = window.matchMedia("(prefers-color-scheme: dark)");

    function apply() {
      const isDark = theme === "dark" || (theme === "system" && systemIsDark.matches);
      document.documentElement.classList.toggle("dark", isDark);
    }

    apply();
    systemIsDark.addEventListener("change", apply);
    return () => systemIsDark.removeEventListener("change", apply);
  }, [theme]);

  function changeTheme(next: Theme) {
    setTheme(next);
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // Not saved, but it works until the page is closed
    }
  }

  return [theme, changeTheme] as const;
}
