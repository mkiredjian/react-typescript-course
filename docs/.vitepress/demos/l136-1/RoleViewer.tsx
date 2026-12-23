import { useEffect, useRef, useState } from "react";
import { getRoles } from "@testing-library/dom";
import { computeAccessibleName } from "dom-accessibility-api";
import TicketPicker from "./TicketPicker";

function RoleViewer() {
  const boxRef = useRef<HTMLDivElement>(null);
  const [lines, setLines] = useState<string[]>([]);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;

    function read() {
      const roles = Object.entries(getRoles(box!)).filter(([role]) => role !== "generic");
      setLines(
        roles.flatMap(([role, elements]) =>
          elements.map((element) => {
            const name = computeAccessibleName(element);
            return name ? `getByRole("${role}", { name: "${name}" })` : `getByRole("${role}")`;
          }),
        ),
      );
    }

    read();
    const observer = new MutationObserver(read);
    observer.observe(box, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div ref={boxRef} className="card">
        <TicketPicker ticketPrice={4500} available={3} onBuy={() => {}} />
      </div>
      <pre style={{ whiteSpace: "pre-wrap", fontSize: 13 }}>{lines.join("\n")}</pre>
    </>
  );
}

export default RoleViewer;
