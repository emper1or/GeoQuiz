import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type AuthSplitProps = {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
};

export function AuthSplit({ title, subtitle, children, footer }: AuthSplitProps) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-background">
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-0 opacity-90",
          "[background:radial-gradient(900px_circle_at_15%_10%,oklch(0.72_0.14_230_/_0.35),transparent_55%),",
          "radial-gradient(700px_circle_at_90%_20%,oklch(0.78_0.12_165_/_0.28),transparent_50%),",
          "radial-gradient(600px_circle_at_50%_100%,oklch(0.75_0.1_55_/_0.2),transparent_55%)]"
        )}
      />
      <div className="relative z-10 mx-auto grid min-h-screen w-full max-w-6xl gap-0 md:grid-cols-2">
        <aside className="hidden flex-col justify-between border-r border-border/60 bg-card/40 p-10 backdrop-blur-sm md:flex">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-lg font-semibold tracking-tight text-foreground"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
                GQ
              </span>
              GeoQuiz
            </Link>
            <h1 className="mt-12 text-3xl font-semibold leading-tight tracking-tight text-balance">
              {title}
            </h1>
            <p className="mt-4 max-w-md text-base text-muted-foreground">{subtitle}</p>
          </div>
          <p className="text-sm text-muted-foreground">
            Map quizzes · live sessions · instant feedback for your class.
          </p>
        </aside>
        <div className="flex flex-col justify-center px-6 py-12 sm:px-10">
          <div className="mx-auto w-full max-w-md space-y-8">
            <div className="md:hidden">
              <Link href="/" className="text-lg font-semibold tracking-tight">
                ← GeoQuiz
              </Link>
            </div>
            {children}
            {footer}
          </div>
        </div>
      </div>
    </div>
  );
}
