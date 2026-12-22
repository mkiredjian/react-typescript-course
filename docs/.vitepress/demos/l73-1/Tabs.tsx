import { createContext, useContext, useId, useState } from "react";
import type { KeyboardEvent, ReactNode } from "react";

type TabsContextValue = {
  activeTab: string;
  setActiveTab: (id: string) => void;
  baseId: string;
};

const TabsContext = createContext<TabsContextValue | null>(null);

function useTabs(): TabsContextValue {
  const value = useContext(TabsContext);
  if (value === null) throw new Error("Tab parts must be used inside <Tabs>");
  return value;
}

type TabsProps = { defaultTab: string; children: ReactNode };

export function Tabs({ defaultTab, children }: TabsProps) {
  const [activeTab, setActiveTab] = useState(defaultTab);
  const baseId = useId();

  return (
    <TabsContext value={{ activeTab, setActiveTab, baseId }}>
      <div>{children}</div>
    </TabsContext>
  );
}

export function TabList({ children }: { children: ReactNode }) {
  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;

    const tabs = [
      ...event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'),
    ];
    const index = tabs.findIndex((tab) => tab === event.target);
    const step = event.key === "ArrowRight" ? 1 : -1;
    const next = tabs[(index + step + tabs.length) % tabs.length];
    next?.focus();
    next?.click();
  }

  return (
    <div role="tablist" onKeyDown={handleKeyDown}>
      {children}
    </div>
  );
}

type PartProps = { id: string; children: ReactNode };

export function Tab({ id, children }: PartProps) {
  const { activeTab, setActiveTab, baseId } = useTabs();
  const isActive = id === activeTab;

  return (
    <button
      type="button"
      role="tab"
      id={`${baseId}-tab-${id}`}
      aria-selected={isActive}
      aria-controls={`${baseId}-panel-${id}`}
      tabIndex={isActive ? 0 : -1}
      onClick={() => setActiveTab(id)}
      style={{ fontWeight: isActive ? "bold" : "normal" }}
    >
      {children}
    </button>
  );
}

export function TabPanel({ id, children }: PartProps) {
  const { activeTab, baseId } = useTabs();
  if (id !== activeTab) return null;

  return (
    <div
      role="tabpanel"
      id={`${baseId}-panel-${id}`}
      aria-labelledby={`${baseId}-tab-${id}`}
    >
      {children}
    </div>
  );
}
