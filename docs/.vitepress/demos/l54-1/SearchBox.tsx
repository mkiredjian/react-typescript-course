import { useState } from "react";

const products = ["Laptop", "Laptop bag", "Mouse", "Desk"];

function SearchBox() {
  const [search, setSearch] = useState("");

  const results = products.filter((name) =>
    name.toLowerCase().includes(search.trim().toLowerCase()),
  );

  return (
    <div>
      <label>
        Search{" "}
        <input value={search} onChange={(event) => setSearch(event.target.value)} />
      </label>
      <button onClick={() => setSearch("")}>Clear</button>
      <p>{results.length} results</p>
      <ul>
        {results.map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ul>
    </div>
  );
}

export default SearchBox;
