import { useState } from "react";
import { apiPath } from "./apiPath";

const getPath = (path: string) => new URL(path, "https://shop.example").pathname;

function readSafePath(name: string) {
  try {
    return getPath(apiPath`/users/${name}`);
  } catch (error) {
    return error instanceof Error ? `Refused: ${error.message}` : "Refused";
  }
}

function PathLab() {
  const [name, setName] = useState("../admin/delete-all");

  return (
    <>
      <label>
        Name: <input value={name} size={26} onChange={(event) => setName(event.target.value)} />
      </label>
      <p>
        ❌ Text only: <code>{getPath(`/api/users/${name}`)}</code>
      </p>
      <p>
        ✅ apiPath: <code>{readSafePath(name)}</code>
      </p>
    </>
  );
}

export default PathLab;
