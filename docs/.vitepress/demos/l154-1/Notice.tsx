import type { ReactNode } from "react";

type Props = {
  title: string;
  children: ReactNode;
  icon?: ReactNode;
  actions?: ReactNode;
};

/** Knows the arrangement. The content comes from outside. */
function Notice({ title, children, icon, actions }: Props) {
  return (
    <section className="card" aria-label={title}>
      <h4>
        {icon} {title}
      </h4>
      {children}
      {actions && <p>{actions}</p>}
    </section>
  );
}

export default Notice;
