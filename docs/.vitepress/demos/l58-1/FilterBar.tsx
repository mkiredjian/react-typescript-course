import { FILTERS } from "./tasks";
import type { Filter } from "./tasks";

const labels: Record<Filter, string> = {
  all: "All",
  active: "Active",
  done: "Done",
};

type FilterBarProps = {
  value: Filter;
  onChange: (filter: Filter) => void;
};

function FilterBar({ value, onChange }: FilterBarProps) {
  return (
    <div className="filter-bar">
      {FILTERS.map((filter) => (
        <button
          key={filter}
          onClick={() => onChange(filter)}
          aria-pressed={filter === value}
        >
          {labels[filter]}
        </button>
      ))}
    </div>
  );
}

export default FilterBar;
