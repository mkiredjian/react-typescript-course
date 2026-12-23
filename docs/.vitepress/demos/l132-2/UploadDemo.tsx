import { useState } from "react";
import type { DragEvent } from "react";
import { uploadFile } from "./upload";

type Upload = {
  id: string;
  file: File;
  percent: number;
  status: "uploading" | "done" | "failed";
};

function UploadDemo() {
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [isOver, setIsOver] = useState(false);

  function change(id: string, changes: Partial<Upload>) {
    setUploads((previous) =>
      previous.map((item) => (item.id === id ? { ...item, ...changes } : item)),
    );
  }

  async function start(id: string, file: File) {
    change(id, { status: "uploading", percent: 0 });
    try {
      await uploadFile(file, (percent) => change(id, { percent }));
      change(id, { status: "done" });
    } catch {
      change(id, { status: "failed" });
    }
  }

  function addFiles(files: Iterable<File>) {
    const added = Array.from(files, (file) => ({
      id: crypto.randomUUID(),
      file,
      percent: 0,
      status: "uploading" as const,
    }));
    setUploads((previous) => [...previous, ...added]);
    added.forEach(({ id, file }) => start(id, file));
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    setIsOver(false);
    addFiles(event.dataTransfer.files);
  }

  return (
    <>
      <div
        className="card"
        style={{ borderStyle: "dashed", borderWidth: 2, opacity: isOver ? 0.6 : 1 }}
        onDragOver={(event) => {
          event.preventDefault();
          setIsOver(true);
        }}
        onDragLeave={() => setIsOver(false)}
        onDrop={handleDrop}
      >
        <label>
          Drop files here, or choose them:{" "}
          <input
            type="file"
            multiple
            onChange={(event) => {
              addFiles(event.target.files ?? []);
              event.target.value = "";
            }}
          />
        </label>
      </div>
      <ul>
        {uploads.map(({ id, file, percent, status }) => (
          <li key={id}>
            {file.name}{" "}
            {status === "uploading" && (
              <>
                <progress value={percent} max={100} aria-label={`Upload of ${file.name}`} />{" "}
                {percent} %
              </>
            )}
            {status === "done" && "✅ done"}
            {status === "failed" && (
              <>
                ❌ failed <button onClick={() => start(id, file)}>Try again</button>
              </>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

export default UploadDemo;
