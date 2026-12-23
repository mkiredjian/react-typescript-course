import { useEffect, useRef } from "react";
import type { Course } from "./courses";

type Props = { course: Course; onClose: () => void };

function CourseDialog({ course, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="course-title"
      onClose={onClose}
      className="m-auto w-[min(28rem,calc(100%-2rem))] rounded-2xl border border-line bg-surface p-6 text-ink backdrop:bg-black/60"
    >
      <h2 id="course-title" className="text-xl font-bold">
        {course.title}
      </h2>
      <p className="mt-2 text-ink-soft">{course.description}</p>
      <form method="dialog" className="mt-6 flex justify-end">
        <button className="h-11 cursor-pointer rounded-lg bg-brand px-5 font-semibold text-on-brand">
          Close
        </button>
      </form>
    </dialog>
  );
}

export default CourseDialog;
