import { sortNames, sorts } from "./filters";
import type { Filters, Sort } from "./filters";
import { categories, categoryNames } from "./types";
import type { Category } from "./types";

type Props = {
  filters: Filters;
  onChange: (changes: Partial<Filters>, options?: { replace: boolean }) => void;
};

const fieldStyle = "mt-1 h-11 w-full rounded-lg border border-stone-500 bg-white px-3";

function FilterPanel({ filters, onChange }: Props) {
  return (
    <search className="grid gap-4 sm:grid-cols-3">
      <label className="font-medium">
        Search
        <input
          type="search"
          defaultValue={filters.q}
          onChange={(event) => onChange({ q: event.target.value }, { replace: true })}
          className={fieldStyle}
        />
      </label>
      <label className="font-medium">
        Category
        <select
          value={filters.category ?? ""}
          onChange={(event) =>
            onChange({ category: (event.target.value || null) as Category | null })
          }
          className={fieldStyle}
        >
          <option value="">All</option>
          {categories.map((category) => (
            <option key={category} value={category}>
              {categoryNames[category]}
            </option>
          ))}
        </select>
      </label>
      <label className="font-medium">
        Sort by
        <select
          value={filters.sort}
          onChange={(event) => onChange({ sort: event.target.value as Sort })}
          className={fieldStyle}
        >
          {sorts.map((sort) => (
            <option key={sort} value={sort}>
              {sortNames[sort]}
            </option>
          ))}
        </select>
      </label>
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={filters.inStock}
          onChange={(event) => onChange({ inStock: event.target.checked })}
          className="size-5 accent-brand"
        />
        Only products in stock
      </label>
    </search>
  );
}

export default FilterPanel;
