import { useToasts } from "./toasts";

function Toaster() {
  const toasts = useToasts((state) => state.toasts);

  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-4 grid gap-2">
      {toasts.map(({ id, text }) => (
        <p key={id} className="mx-auto rounded-lg bg-slate-800 px-4 py-2 text-white shadow-lg">
          {text}
        </p>
      ))}
    </div>
  );
}

export default Toaster;
