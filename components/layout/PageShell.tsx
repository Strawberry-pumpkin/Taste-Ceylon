import type { ReactNode } from "react";

type PageShellProps = {
  title: string;
  children?: ReactNode;
};

export function PageShell({ title, children }: PageShellProps) {
  return (
    <main className="mx-auto w-full max-w-content min-w-0 flex-1 px-gutter py-6">
      <h1 className="text-h1 desk:text-h1-desk">{title}</h1>
      {children ? <div className="mt-4 text-mute">{children}</div> : null}
    </main>
  );
}
