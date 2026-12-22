import { useId } from "react";

type SelectProps<T> = {
  label: string;
  options: readonly T[];
  value: T;
  getLabel: (option: T) => string;
  onChange: (option: T) => void;
};

function Select<T>({ label, options, value, getLabel, onChange }: SelectProps<T>) {
  const id = useId();

  return (
    <div>
      <label htmlFor={id}>{label}</label>{" "}
      <select
        id={id}
        value={options.indexOf(value)}
        onChange={(event) => onChange(options[Number(event.target.value)])}
      >
        {options.map((option, index) => (
          <option key={getLabel(option)} value={index}>
            {getLabel(option)}
          </option>
        ))}
      </select>
    </div>
  );
}

export default Select;
