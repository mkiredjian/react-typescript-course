import { useState } from "react";
import "./profile.css";

function Profile() {
  return (
    <article className="profile">
      <div className="avatar" />
      <p>
        <strong>Anna Petrosyan</strong>
        <br />
        Frontend developer
      </p>
    </article>
  );
}

function ContainerDemo() {
  const [width, setWidth] = useState(240);

  return (
    <>
      <label>
        Width of the parent: {width}px{" "}
        <input
          type="range"
          min={180}
          max={480}
          value={width}
          onChange={(event) => setWidth(Number(event.target.value))}
        />
      </label>
      <div className="slot" style={{ width, maxWidth: "100%", marginTop: 16 }}>
        <Profile />
      </div>
    </>
  );
}

export default ContainerDemo;
