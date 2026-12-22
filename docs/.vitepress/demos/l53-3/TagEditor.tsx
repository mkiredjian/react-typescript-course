import { useState } from "react";

function TagEditor() {
  const [tags, setTags] = useState(["react"]);
  const [text, setText] = useState("");

  function handleAdd() {
    const tag = text.trim().toLowerCase();
    if (tag === "" || tags.includes(tag)) return;

    setTags([...tags, tag]);
    setText("");
  }

  return (
    <div>
      <label>
        New tag{" "}
        <input value={text} onChange={(event) => setText(event.target.value)} />
      </label>
      <button onClick={handleAdd}>Add</button>
      <p>
        {tags.map((tag) => (
          <button
            key={tag}
            onClick={() => setTags(tags.filter((t) => t !== tag))}
            aria-label={`Remove ${tag}`}
          >
            {tag} ✕
          </button>
        ))}
      </p>
    </div>
  );
}

export default TagEditor;
