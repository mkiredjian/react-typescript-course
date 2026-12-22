import { useLocalStorage } from "./useLocalStorage";

const isString = (value: unknown): value is string => typeof value === "string";

function StorageDemo() {
  const [name, setName] = useLocalStorage("demo-name", "", isString);

  return (
    <div>
      <label>
        Your name{" "}
        <input value={name} onChange={(event) => setName(event.target.value)} />
      </label>
      <p>Type something and reload the page. It is still there.</p>
    </div>
  );
}

export default StorageDemo;
