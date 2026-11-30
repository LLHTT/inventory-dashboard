import type { ReactNode } from 'react';

export interface PageLayoutProps {
  title: string;
  /** Header content, such as badges and actions. */
  meta?: ReactNode;
  children: ReactNode;
}

export function PageLayout({ title, meta, children }: PageLayoutProps) {
  return (
    <div className="min-h-screen">
      <header className="flex flex-wrap items-center justify-between gap-4 bg-inverse px-4 py-3 text-inverse-foreground md:px-6">
        <h1 className="text-xl font-semibold">{title}</h1>
        {meta && <div className="flex flex-wrap items-center gap-3">{meta}</div>}
      </header>
      <div aria-hidden="true" className="h-1 bg-brand" />
      <main className="mx-auto flex w-full max-w-page flex-col gap-4 p-4 md:p-6">{children}</main>
    </div>
  );
}
