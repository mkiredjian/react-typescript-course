import { useState } from "react";
import RichText from "./RichText";

// Fixed examples. A real attacker would write more dangerous code
const comments: Record<string, string> = {
  "A nice comment": "I <b>love</b> this product!",
  "Image with an error": `Hello <img src="x" onerror="this.replaceWith('💥 Foreign code is running!')">`,
  "Link with code": `<a href="javascript:void(document.title='Hacked')">Win a prize</a>`,
  "False form": `<form action="https://evil.example">Please log in again: <input placeholder="Password"></form>`,
};

function XssLab() {
  const [name, setName] = useState("Image with an error");
  const html = comments[name];

  return (
    <>
      <label>
        Comment:{" "}
        <select value={name} onChange={(event) => setName(event.target.value)}>
          {Object.keys(comments).map((key) => (
            <option key={key}>{key}</option>
          ))}
        </select>
      </label>
      <h4>As text: {"{html}"}</h4>
      <div className="card">{html}</div>
      <h4>❌ dangerouslySetInnerHTML without cleaning</h4>
      <div className="card" key={name} dangerouslySetInnerHTML={{ __html: html }} />
      <h4>✅ Cleaned with DOMPurify</h4>
      <div className="card">
        <RichText html={html} />
      </div>
    </>
  );
}

export default XssLab;
