import { memo, useCallback, useState } from "react";

type RowProps = {
  id: number;
  isSelected: boolean;
  onSelect: (id: number) => void;
};

const Row = memo(function Row({ id, isSelected, onSelect }: RowProps) {
  return (
    <button onClick={() => onSelect(id)} aria-pressed={isSelected}>
      Row {id}
    </button>
  );
});

const ids = Array.from({ length: 12 }, (_, index) => index + 1);

function CallbackDemo() {
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const handleSelect = useCallback((id: number) => {
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((i) => i !== id) : [...current, id],
    );
  }, []);

  return (
    <div>
      {ids.map((id) => (
        <Row
          key={id}
          id={id}
          isSelected={selectedIds.includes(id)}
          onSelect={handleSelect}
        />
      ))}
      <p>{selectedIds.length} selected</p>
    </div>
  );
}

export default CallbackDemo;
