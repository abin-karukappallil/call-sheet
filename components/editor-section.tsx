import type { ReactNode } from "react";

export function EditorSection({
  id,
  title,
  icon,
  count,
  children,
}: {
  id: string;
  title: string;
  icon: ReactNode;
  count?: number;
  children: ReactNode;
}) {
  return (
    <section className="editor-card" aria-labelledby={id}>
      <div className="section-heading">
        <span className="section-icon">{icon}</span>
        <h2 id={id}>{title}</h2>
        {count !== undefined && <span className="entry-count">{count}</span>}
      </div>
      {children}
    </section>
  );
}
