import { useId } from "react";

function EmailField({ label }: { label: string }) {
  const id = useId();

  return (
    <p>
      <label htmlFor={id}>{label}</label> <input id={id} type="email" />
    </p>
  );
}

function EmailForm() {
  return (
    <div>
      <EmailField label="Private email" />
      <EmailField label="Work email" />
    </div>
  );
}

export { EmailForm as default };
