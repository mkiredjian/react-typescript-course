import { useState } from "react";
import type { ReactNode } from "react";
import SlowPart from "./SlowPart";

function ColorBox({ children }: { children: ReactNode }) {
  const [color, setColor] = useState("#646cff");

  return (
    <div style={{ borderLeft: `6px solid ${color}`, paddingLeft: 10 }}>
      <label>
        Color{" "}
        <input
          type="color"
          value={color}
          onChange={(event) => setColor(event.target.value)}
        />
      </label>
      {children}
    </div>
  );
}

function WithChildren() {
  return (
    <ColorBox>
      <SlowPart />
    </ColorBox>
  );
}

export default WithChildren;
