type SearchFieldProps = {
  value: string;
  onChange: (value: string) => void;
};

function SearchField({ value, onChange }: SearchFieldProps) {
  return (
    <label>
      Search{" "}
      <input value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

export default SearchField;
