# Lesson 73: Compound components

Module 6, Chapter 1. The goal is to build components that work together as a team, such as tabs or menus.

## What problem does it solve?

You want to build tabs. The first idea is one component with a configuration:

```tsx
<Tabs
  tabs={[
    { id: "info", label: "Info", content: <Info />, icon: "ℹ️" },
    { id: "reviews", label: "Reviews", content: <Reviews />, badge: 3 },
  ]}
  labelPosition="top"
/>
```

Soon somebody wants a line between two tabs, or a button next to them. Each wish needs another option.

HTML has a better idea. `<select>` and `<option>` are two elements that belong together. You arrange them freely, and they communicate in secret. **Compound components** do the same:

```tsx
<Tabs defaultTab="info">
  <TabList>
    <Tab id="info">Info</Tab>
    <Tab id="reviews">Reviews (3)</Tab>
  </TabList>
  <TabPanel id="info">...</TabPanel>
  <TabPanel id="reviews">...</TabPanel>
</Tabs>
```

## How do they communicate?

Through a **context** (Lesson 65). `Tabs` keeps the state and provides it. The other parts read it.

```tsx
// src/Tabs.tsx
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
```

```tsx
// src/TabsDemo.tsx
import { Tab, TabList, TabPanel, Tabs } from "./Tabs";

function TabsDemo() {
  return (
    <Tabs defaultTab="info">
      <TabList>
        <Tab id="info">Info</Tab>
        <Tab id="reviews">Reviews (2)</Tab>
        <Tab id="delivery">Delivery</Tab>
      </TabList>

      <TabPanel id="info">
        <p>A light laptop with a long battery life.</p>
      </TabPanel>
      <TabPanel id="reviews">
        <p>★★★★★ Great!</p>
        <p>★★★★☆ Good, but the fan is loud.</p>
      </TabPanel>
      <TabPanel id="delivery">
        <p>Two to four days.</p>
      </TabPanel>
    </Tabs>
  );
}

export default TabsDemo;
```

<LiveDemo name="l73-1/TabsDemo" />

Click a tab, then use the left and right arrow keys.

**What to notice:**

1. The user of `Tabs` doesn't see any state. It is hidden inside.
2. Order and content are free. You can put anything between the parts.
3. `useTabs` gives a clear message if somebody uses `Tab` without `Tabs`.
4. **Accessibility** is built in once, for everybody. `role`, `aria-selected` and `aria-controls` tell screen readers that these are tabs.
5. `tabIndex={-1}` takes the inactive tabs out of the Tab-key order. You move between tabs with the arrow keys, as users expect.

## Controlled or uncontrolled?

At the moment, `Tabs` manages its own state, like an uncontrolled input (Lesson 54). Sometimes the parent wants control, for example to open "Reviews" with a link. Good libraries offer both:

```tsx
type TabsProps = {
  defaultTab: string;
  tab?: string;
  onTabChange?: (id: string) => void;
  children: ReactNode;
};

const [internalTab, setInternalTab] = useState(defaultTab);
const activeTab = tab ?? internalTab;

function setActiveTab(id: string) {
  setInternalTab(id);
  onTabChange?.(id);
}
```

If the parent sends `tab`, this value wins. Otherwise, the component uses its own state.

## Should you write this yourself?

For learning, yes. In a real project, ready-made **headless** libraries, such as Radix UI, React Aria or Headless UI, offer tabs, menus and dialogs with complete accessibility. "Headless" means that they bring the behavior, and you bring the design. Now that you know the pattern, you will recognize it immediately in their documentation. Module 10 compares component libraries.

## When is this pattern useful?

| Useful | Too much |
| --- | --- |
| Tabs, accordions, menus, dialogs, cards with parts | A button, an avatar |
| Several parts share one state | There is no shared state |
| Many people use it in many arrangements | It is used once |

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Finding the parts with `React.Children.map` and `cloneElement` | This older technique breaks as soon as somebody adds a `<div>` in between. Use a context. |
| No check for a missing provider | Throw a clear error |
| Forgetting the keyboard | Test without a mouse |

## Exercises

**Exercise 1.** What happens if you write `<Tab id="x">` outside of `<Tabs>`?

**Exercise 2 (coding).** Build an accordion: `Accordion`, `AccordionItem` with a title. Only one item can be open.

## Solutions

**Exercise 1.** `useTabs` throws "Tab parts must be used inside `<Tabs>`".

**Exercise 2**

```tsx
// src/Accordion.tsx
import { createContext, useContext, useState } from "react";
import type { ReactNode } from "react";

type AccordionContextValue = {
  openId: string | null;
  toggle: (id: string) => void;
};

const AccordionContext = createContext<AccordionContextValue | null>(null);

function Accordion({ children }: { children: ReactNode }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const toggle = (id: string) => setOpenId(openId === id ? null : id);

  return <AccordionContext value={{ openId, toggle }}>{children}</AccordionContext>;
}

type ItemProps = { id: string; title: string; children: ReactNode };

function AccordionItem({ id, title, children }: ItemProps) {
  const context = useContext(AccordionContext);
  if (context === null) throw new Error("AccordionItem needs Accordion");
  const isOpen = context.openId === id;

  return (
    <section>
      <button type="button" aria-expanded={isOpen} onClick={() => context.toggle(id)}>
        {isOpen ? "▼" : "▶"} {title}
      </button>
      {isOpen && <div>{children}</div>}
    </section>
  );
}

function AccordionDemo() {
  return (
    <Accordion>
      <AccordionItem id="a" title="What is React?">
        A library for user interfaces.
      </AccordionItem>
      <p>You can put anything between the items.</p>
      <AccordionItem id="b" title="What is TypeScript?">
        JavaScript with types.
      </AccordionItem>
    </Accordion>
  );
}

export { AccordionDemo as default };
```

<LiveDemo name="l73-2/Accordion" />

Compare it with the accordion from Lesson 56. There, the parent had to pass `isOpen` and `onToggle` to each panel. Here, the parts organize themselves.
