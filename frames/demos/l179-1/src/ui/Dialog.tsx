import { useId, useLayoutEffect, useRef } from "react";
import type { ReactNode } from "react";

type Props = { title: string; children: ReactNode; onClose: () => void };

/** Is open as long as it is rendered. */
function Dialog({ title, children, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  // Not useEffect: its cleanup would run when the dialog has already left the page
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog?.open) dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="m-auto w-full max-w-md rounded-xl bg-white p-6 text-ink backdrop:bg-black/50"
    >
      <h2 id={titleId} className="mb-4 text-xl font-bold">
        {title}
      </h2>
      {children}
    </dialog>
  );
}

export default Dialog;
