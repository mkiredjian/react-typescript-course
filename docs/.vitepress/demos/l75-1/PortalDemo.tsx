import { useState } from "react";
import { createPortal } from "react-dom";

function PortalDemo() {
  const [isVisible, setIsVisible] = useState(false);
  const [clicks, setClicks] = useState(0);

  return (
    <div
      className="card"
      style={{ overflow: "hidden", height: 90 }}
      onClick={() => setClicks(clicks + 1)}
    >
      <button onClick={() => setIsVisible(!isVisible)}>
        {isVisible ? "Hide" : "Show"} the message
      </button>
      <p>Clicks that arrived in this box: {clicks}</p>

      {isVisible &&
        createPortal(
          <button
            type="button"
            style={{
              position: "fixed",
              right: 16,
              bottom: 16,
              zIndex: 1000,
              padding: "12px 16px",
              borderRadius: 8,
              border: 0,
              background: "#1f2937",
              color: "white",
            }}
          >
            I am outside the box. Click me!
          </button>,
          document.body,
        )}
    </div>
  );
}

export default PortalDemo;
