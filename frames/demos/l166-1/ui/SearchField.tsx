import { useEffect, useRef } from "react";
import Field from "./Field";

type Props = { label: string; value: string; onSearch: (text: string) => void };

/** Reports the text when the user stops typing for a moment. */
function SearchField({ label, value, onSearch }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const onSearchRef = useRef(onSearch);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    onSearchRef.current = onSearch;
  });

  // The value has changed from outside, for example with the Back button
  useEffect(() => {
    const input = inputRef.current;
    if (input && input !== document.activeElement) input.value = value;
  }, [value]);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  function handleChange(text: string) {
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => onSearchRef.current(text), 300);
  }

  return (
    <Field label={label}>
      {(control) => (
        <input
          {...control}
          ref={inputRef}
          type="search"
          defaultValue={value}
          onChange={(event) => handleChange(event.target.value)}
        />
      )}
    </Field>
  );
}

export default SearchField;
