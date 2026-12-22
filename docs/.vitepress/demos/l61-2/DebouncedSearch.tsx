import { useEffect, useState } from "react";

function DebouncedSearch() {
  const [text, setText] = useState("");
  const [searchText, setSearchText] = useState("");

  useEffect(() => {
    const timerId = setTimeout(() => setSearchText(text), 500);
    return () => clearTimeout(timerId);
  }, [text]);

  return (
    <div>
      <label>
        Search <input value={text} onChange={(event) => setText(event.target.value)} />
      </label>
      <p>Searching for: {searchText === "" ? "nothing" : `"${searchText}"`}</p>
    </div>
  );
}

export default DebouncedSearch;
