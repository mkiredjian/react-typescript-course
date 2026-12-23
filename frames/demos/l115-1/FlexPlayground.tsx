import { useState } from "react";
import type { CSSProperties } from "react";
import "./playground.css";

const options = {
  flexDirection: ["row", "column"],
  justifyContent: ["flex-start", "center", "flex-end", "space-between", "space-evenly"],
  alignItems: ["stretch", "flex-start", "center", "flex-end"],
} as const;

type Name = keyof typeof options;
const names = Object.keys(options) as Name[];

function FlexPlayground() {
  const [style, setStyle] = useState<CSSProperties>({
    flexDirection: "row",
    justifyContent: "flex-start",
    alignItems: "stretch",
  });

  return (
    <>
      {names.map((name) => (
        <label key={name} style={{ marginRight: 12 }}>
          {name}{" "}
          <select
            value={String(style[name])}
            onChange={(event) => setStyle({ ...style, [name]: event.target.value })}
          >
            {options[name].map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
      ))}
      <div className="stage" style={style}>
        <div>A</div>
        <div>B is taller</div>
        <div>C</div>
      </div>
    </>
  );
}

export default FlexPlayground;
