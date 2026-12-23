# Lesson 132: Files

Module 11, Chapter 2. The goal is to choose files, check them, show a preview, and upload them. This lesson also reviews Chapter 2.

## The basics

`<input type="file">` gives you a `FileList`, a list of `File` objects:

```tsx
<input
  type="file"
  accept="image/png, image/jpeg"
  multiple
  onChange={(event) => {
    const files = Array.from(event.target.files ?? []);
    console.log(files[0].name, files[0].size, files[0].type);
  }}
/>
```

- `accept` is only a **suggestion** for the window that opens. The user can still choose something else. So check it.
- `size` is in bytes.
- `type` comes from the name of the file. If someone renames `virus.exe` to `cat.png`, the type is `image/png`. The **server** must look into the content.
- A file input is always uncontrolled. You can't set its value.

## With React Hook Form and Zod

```tsx
// src/AvatarForm.tsx
import { useEffect, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";

const MAX_SIZE = 2 * 1024 * 1024;

const avatarSchema = z.object({
  photo: z
    .custom<FileList>((value) => value instanceof FileList)
    .transform((files) => files.item(0) ?? undefined)
    .pipe(
      z
        .file("Please choose a photo")
        .mime(["image/png", "image/jpeg", "image/webp"], "Only PNG, JPEG or WebP")
        .max(MAX_SIZE, "The photo must be smaller than 2 MB"),
    ),
});

function Preview({ file }: { file: File }) {
  const imageRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    if (imageRef.current) imageRef.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return <img ref={imageRef} alt="Preview of your photo" width={96} height={96} />;
}

function AvatarForm() {
  const [message, setMessage] = useState("");
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(avatarSchema), mode: "onChange" });
  const file = useWatch({ control, name: "photo" })?.item(0);

  return (
    <form
      onSubmit={handleSubmit(({ photo }) =>
        setMessage(`${photo.name} is ready (${Math.ceil(photo.size / 1024)} KB)`),
      )}
      noValidate
    >
      <label>
        Your photo{" "}
        <input type="file" accept="image/png, image/jpeg, image/webp" {...register("photo")} />
      </label>
      <p className="error">{errors.photo?.message}</p>
      {file && !errors.photo && <Preview file={file} />}
      <p>
        <button>Save</button>
      </p>
      <p role="status">{message}</p>
    </form>
  );
}

export default AvatarForm;
```

<LiveDemo name="l132-1/AvatarForm" />

The file stays on your computer. Nothing is uploaded in this demo. Also try a file that isn't an image.

**Line by line:**

1. RHF gives a `FileList`, but we want **one** file. `transform` takes the first one, and `pipe` checks it.
2. `z.file()` knows `mime` for the type, and `min` and `max` for the size.
3. `URL.createObjectURL(file)` creates a temporary address like `blob:https://...`, which an `<img>` can show. The file isn't sent anywhere.
4. This address needs memory until you call `revokeObjectURL`. So it is created and removed in an effect. The effect writes it directly into the image, so no state is needed.

## Drag and drop

A drop area is nice, but **never** the only way: it doesn't work with a keyboard, and hardly on a phone. So the area contains a normal file input.

```ts
// src/upload.ts
/** Plays an upload. The real version is shown below. */
export function uploadFile(file: File, onProgress: (percent: number) => void) {
  return new Promise<void>((resolve, reject) => {
    let percent = 0;
    const timer = setInterval(() => {
      percent = Math.min(100, percent + 10 + Math.random() * 15);
      onProgress(Math.round(percent));
      if (file.name.includes("error") && percent > 50) {
        clearInterval(timer);
        reject(new Error("The upload was interrupted"));
      } else if (percent === 100) {
        clearInterval(timer);
        resolve();
      }
    }, 200);
  });
}
```

```tsx
// src/UploadDemo.tsx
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
```

<LiveDemo name="l132-2/UploadDemo" />

This demo also only pretends to upload. A file with "error" in its name fails.

**The important lines:**

- `event.preventDefault()` in `onDragOver` **and** `onDrop`. Without the first one, dropping isn't allowed. Without the second one, the browser opens the file.
- `event.target.value = ""` after choosing. Otherwise the same file can't be chosen a second time, because nothing "changes".
- Each file has its own state. If one fails, the others continue.
- `setUploads` always uses the function form, because several uploads change the list at the same time (Lesson 52).

## The real upload

With `fetch`, it is short (Lesson 94):

```ts
const form = new FormData();
form.append("photo", file);
await fetch("/api/photos", { method: "POST", body: form });
```

Don't set the `Content-Type`. The browser does it.

`fetch` can't report the progress in a simple way. If you need it, use Axios with `onUploadProgress`, or the older `XMLHttpRequest`:

```ts
export function uploadFile(file: File, onProgress: (percent: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const form = new FormData();
    form.append("photo", file);

    const xhr = new XMLHttpRequest();
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onload = () => (xhr.status < 300 ? resolve() : reject(new Error(`Error ${xhr.status}`)));
    xhr.onerror = () => reject(new Error("No connection"));
    xhr.open("POST", "/api/photos");
    xhr.send(form);
  });
}
```

In Spring Boot, the other side is `@RequestParam("photo") MultipartFile photo`. Its default limit is 1 MB per file (`spring.servlet.multipart.max-file-size`), a frequent surprise.

### Large files

For large files, many apps send the file **directly** to a storage such as Amazon S3. The server only creates a temporary address (a *presigned URL*) and never touches the file itself. So one slow upload doesn't block your server.

## What the server must check

1. The size, before reading everything.
2. The real content, not only the name.
3. A new, random file name. Never use the name from the user as a path: `../../config` is an attack.
4. Files of users should be delivered from another domain, or as a download. An SVG or HTML file can contain JavaScript.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Trusting `accept` | Check the type and the size |
| `createObjectURL` without `revokeObjectURL` | Clean up in the effect |
| `value={file}` for a file input | It is always uncontrolled |
| Setting `Content-Type: multipart/form-data` by hand | Leave it out |
| Only drag and drop | Always also a normal input |

## Exercises

**Exercise 1.** The user may choose up to 3 images. Write the schema for the `FileList`.

**Exercise 2.** Why can't you put a chosen file into `localStorage`, to restore the form later?

**Exercise 3.** Show the total size of all uploads in MB in `UploadDemo`.

## Solutions

**Exercise 1.**

```ts
const imagesSchema = z
  .custom<FileList>((value) => value instanceof FileList)
  .transform((files) => Array.from(files))
  .pipe(
    z
      .array(z.file().mime(["image/png", "image/jpeg"], "Only PNG or JPEG"))
      .min(1, "Please choose an image")
      .max(3, "At most 3 images"),
  );
```

**Exercise 2.** `localStorage` can only store text, and only about 5 MB. A better way: upload the file immediately, and save only its id in the form.

**Exercise 3.** It is calculated, so no state is needed:

```tsx
const megabytes = uploads.reduce((sum, { file }) => sum + file.size, 0) / 1024 / 1024;
<p>{megabytes.toFixed(1)} MB</p>;
```

## Chapter 2 review

**Key takeaways**

- Write a component for each kind of field, with label, error and `aria` attributes.
- `register` is for real inputs, and `Controller` for everything with `value` and `onChange`.
- `useFieldArray` manages rows. Use its id as the key.
- `useWatch` belongs into the smallest component that needs the value.
- Check files on the server. The browser only helps.

**Terminology**

| Term | Meaning |
| --- | --- |
| Controller | Connects a controlled component with the form |
| Field array | A list of rows in a form |
| `FormData` | The format for sending files |
| Object URL | A temporary address for a file in the browser |
| Presigned URL | A temporary address for uploading directly to a storage |

**Knowledge assessment**

1. When do you need `Controller`?
2. Why is `key={index}` wrong in a field array?
3. What is the difference between `watch` and `useWatch`?
4. A user uploads `photo.png`. Is it an image?

::: details Show the answers
1. When a component has no real input that RHF can read, but `value` and `onChange`.
2. After removing a row, the fields would keep the texts of the wrong rows.
3. `watch` renders the whole form and doesn't work with the React Compiler. `useWatch` renders only its component.
4. Nobody knows. The name can be wrong. The server must check the content.
:::
