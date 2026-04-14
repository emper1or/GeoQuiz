"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { LogoutButton } from "@/components/auth/logout-button";

export function TeacherChrome({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-border/70 bg-card/70 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-4">
          <Link href="/teacher/dashboard" className="flex items-center gap-2 font-semibold tracking-tight">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-sm text-primary-foreground shadow-sm">
              GQ
            </span>
            <span>Teacher</span>
          </Link>
          <div className="flex items-center gap-2">
            <ButtonLink href="/">Home</ButtonLink>
            <LogoutButton />
          </div>
        </div>
      </header>
      {children}
    </div>
  );
}

function ButtonLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="rounded-lg border border-border bg-background/80 px-3 py-1.5 text-sm font-medium text-foreground shadow-sm transition hover:bg-muted"
    >
      {children}
    </Link>
  );
}
