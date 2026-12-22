import type { ReactNode } from "react";

type PanelProps = {
  title: string;
  actions?: ReactNode;
  children: ReactNode;
};

function Panel({ title, actions, children }: PanelProps) {
  return (
    <section className="card">
      <header className="row">
        <h3>{title}</h3>
        {actions}
      </header>
      {children}
    </section>
  );
}

export default Panel;
