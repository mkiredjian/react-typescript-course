import { useState } from "react";
import type { ReactNode } from "react";

type PanelProps = {
  title: string;
  isOpen: boolean;
  onToggle: () => void;
  children: ReactNode;
};

function Panel({ title, isOpen, onToggle, children }: PanelProps) {
  return (
    <section>
      <button onClick={onToggle} aria-expanded={isOpen}>
        {isOpen ? "▼" : "▶"} {title}
      </button>
      {isOpen && <p>{children}</p>}
    </section>
  );
}

const sections = [
  { id: "delivery", title: "Delivery", text: "Two to four days." },
  { id: "returns", title: "Returns", text: "Within 30 days." },
  { id: "payment", title: "Payment", text: "Card or transfer." },
];

function Accordion() {
  const [openId, setOpenId] = useState<string | null>("delivery");

  return (
    <div>
      {sections.map((section) => (
        <Panel
          key={section.id}
          title={section.title}
          isOpen={openId === section.id}
          onToggle={() => setOpenId(openId === section.id ? null : section.id)}
        >
          {section.text}
        </Panel>
      ))}
    </div>
  );
}

export default Accordion;
