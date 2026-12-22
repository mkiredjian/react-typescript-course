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
