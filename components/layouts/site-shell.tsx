import Link from "next/link";
import type { ReactNode } from "react";

type SiteShellProps = {
  title: string;
  description?: string;
  children?: ReactNode;
};

export function SiteShell({ title, description, children }: SiteShellProps) {
  return (
    <div className="mx-auto flex min-h-[55vh] max-w-3xl flex-col gap-6 px-6 py-12">
      <div className="rounded-2xl border border-border/80 bg-card/80 p-8 shadow-md backdrop-blur-sm">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-balance">{title}</h1>
          {description ? (
            <p className="mt-3 text-base text-muted-foreground">{description}</p>
          ) : null}
        </div>
        {children ? <div className="mt-8">{children}</div> : null}
      </div>
      <p className="text-center text-sm text-muted-foreground">
        <Link href="/" className="font-medium text-primary underline-offset-4 hover:underline">
          Back to home
        </Link>
      </p>
    </div>
  );
}
