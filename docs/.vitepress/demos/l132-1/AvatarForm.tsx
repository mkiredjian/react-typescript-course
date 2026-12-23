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
