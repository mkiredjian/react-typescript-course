import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Theme = "light" | "dark";

type Settings = { theme: Theme; fontSize: number };

type SettingsStore = Settings & {
  isPanelOpen: boolean;
  setTheme: (theme: Theme) => void;
  changeFontSize: (step: number) => void;
  togglePanel: () => void;
  reset: () => void;
};

const defaults: Settings = { theme: "light", fontSize: 16 };

function readSettings(saved: unknown): Settings {
  const values: Partial<Record<keyof Settings, unknown>> =
    typeof saved === "object" && saved !== null ? saved : {};
  const { theme, fontSize } = values;

  return {
    theme: theme === "dark" || theme === "light" ? theme : defaults.theme,
    fontSize:
      typeof fontSize === "number" && fontSize >= 12 && fontSize <= 28
        ? fontSize
        : defaults.fontSize,
  };
}

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      ...defaults,
      isPanelOpen: true,
      setTheme: (theme) => set({ theme }),
      changeFontSize: (step) =>
        set((state) => ({ fontSize: Math.min(28, Math.max(12, state.fontSize + step)) })),
      togglePanel: () => set((state) => ({ isPanelOpen: !state.isPanelOpen })),
      reset: () => set(defaults),
    }),
    {
      name: "course:settings",
      partialize: ({ theme, fontSize }) => ({ theme, fontSize }),
      merge: (saved, current) => ({ ...current, ...readSettings(saved) }),
    },
  ),
);
