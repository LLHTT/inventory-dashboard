import { useId, type ReactNode } from 'react';

export interface CardProps {
  title?: string;
  children: ReactNode;
}

export function Card({ title, children }: CardProps) {
  const titleId = useId();

  return (
    <section
      aria-labelledby={title ? titleId : undefined}
      className="flex min-w-0 flex-col gap-4 rounded-card border border-border bg-surface p-4 wrap-anywhere text-foreground shadow-card"
    >
      {title && (
        <h2 id={titleId} className="text-lg font-semibold">
          {title}
        </h2>
      )}
      {children}
    </section>
  );
}
