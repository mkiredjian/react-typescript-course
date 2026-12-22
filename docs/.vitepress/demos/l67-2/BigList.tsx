import { useMemo, useState } from "react";

const allItems = Array.from({ length: 20_000 }, (_, index) => ({
  id: index,
  name: `Product ${(index * 7919) % 20_000}`,
}));

function BigList() {
  const [search, setSearch] = useState("");
  const [isBold, setIsBold] = useState(false);

  const results = useMemo(
    () =>
      allItems
        .filter((item) => item.name.includes(search))
        .toSorted((a, b) => a.name.localeCompare(b.name)),
    [search],
  );

  return (
    <div>
      <label>
        Search <input value={search} onChange={(event) => setSearch(event.target.value)} />
      </label>
      <label>
        <input
          type="checkbox"
          checked={isBold}
          onChange={(event) => setIsBold(event.target.checked)}
        />{" "}
        Bold
      </label>
      <p style={{ fontWeight: isBold ? "bold" : "normal" }}>
        {results.length} results. First: {results[0]?.name ?? "none"}
      </p>
    </div>
  );
}

export default BigList;
