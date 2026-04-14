"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Globe2,
  MapPin,
  Sparkles,
  Users,
  LayoutDashboard,
  LogOut,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { getAccessToken, clearSession } from "@/lib/auth";

const steps = [
  {
    step: "1",
    title: "Build a quiz",
    body: "Add locations, tune distance tolerance, and timing.",
    icon: MapPin,
    tint: "from-sky-500/15 to-cyan-500/10",
  },
  {
    step: "2",
    title: "Launch a session",
    body: "Share a short code; students join from any device.",
    icon: Users,
    tint: "from-emerald-500/15 to-teal-500/10",
  },
  {
    step: "3",
    title: "Review results",
    body: "See scores, distances, and export when you need them.",
    icon: Sparkles,
    tint: "from-amber-500/15 to-orange-500/10",
  },
];

function TeacherHomeView() {
  return (
    <>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-16 px-6 py-16">
        <section className="space-y-8">
          <div>
            <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
              Welcome back, Teacher!
            </h1>
            <p className="mt-4 text-lg text-muted-foreground">
              Jump into your dashboard or start a new session right away.
            </p>
          </div>

          <div className="flex flex-wrap gap-4">
            <Button
              size="lg"
              nativeButton={false}
              render={<Link href="/teacher/dashboard" />}
            >
              <LayoutDashboard className="mr-2 h-5 w-5" aria-hidden />
              Go to Dashboard
            </Button>
            <Button
              variant="secondary"
              size="lg"
              nativeButton={false}
              render={<Link href="/teacher/classrooms" />}
            >
              <Users className="mr-2 h-5 w-5" aria-hidden />
              Manage Classrooms
            </Button>
            <Button
              variant="outline"
              size="lg"
              nativeButton={false}
              render={<Link href="/teacher/sessions/new" />}
            >
              Start a Session
            </Button>
          </div>
        </section>

        <section className="grid gap-6 sm:grid-cols-3">
          {steps.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className={`group relative overflow-hidden rounded-2xl border border-border/80 bg-gradient-to-br ${item.tint} p-6 shadow-sm ring-1 ring-border/60`}
              >
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-card/90 text-primary shadow-sm ring-1 ring-border/70">
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <p className="text-sm font-semibold text-primary">
                    Step {item.step}
                  </p>
                </div>
                <h2 className="mt-4 text-lg font-semibold tracking-tight">
                  {item.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {item.body}
                </p>
              </div>
            );
          })}
        </section>
      </main>
    </>
  );
}

function GuestHomeView() {
  return (
    <>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-16 px-6 py-16">
        <section className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div className="space-y-6">
            <p className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-card/70 px-3 py-1 text-xs font-medium text-muted-foreground shadow-sm backdrop-blur">
              <span
                className="h-1.5 w-1.5 rounded-full bg-primary"
                aria-hidden
              />
              Geography teachers · live map quizzes
            </p>
            <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
              Make geography stick with{" "}
              <span className="bg-gradient-to-r from-primary via-sky-500 to-cyan-500 bg-clip-text text-transparent">
                interactive maps
              </span>
            </h1>
            <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">
              Create quizzes, launch a session code, and let students mark
              answers on the map in real time—perfect for quick checks and
              classroom energy.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button nativeButton={false} render={<Link href="/auth/login" />}>
                I&apos;m a teacher
              </Button>
              <Button
                variant="secondary"
                nativeButton={false}
                render={<Link href="/join" />}
              >
                Join with a code
              </Button>
            </div>
          </div>
          <div className="relative isolate overflow-hidden rounded-3xl border border-border/70 bg-gradient-to-br from-primary/15 via-card/80 to-accent/25 p-8 shadow-lg backdrop-blur">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-cyan-400/20 blur-3xl"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-primary/25 blur-3xl"
            />
            <div className="relative space-y-4">
              <p className="text-sm font-semibold text-foreground">
                What you get
              </p>
              <ul className="space-y-3 text-sm text-muted-foreground">
                <li className="flex gap-3 rounded-xl bg-background/50 p-3 ring-1 ring-border/60">
                  <MapPin
                    className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                    aria-hidden
                  />
                  Map-first questions with distance-based scoring (coming soon).
                </li>
                <li className="flex gap-3 rounded-xl bg-background/50 p-3 ring-1 ring-border/60">
                  <Users
                    className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                    aria-hidden
                  />
                  Students join with a simple code—no accounts required on their
                  side.
                </li>
                <li className="flex gap-3 rounded-xl bg-background/50 p-3 ring-1 ring-border/60">
                  <Sparkles
                    className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                    aria-hidden
                  />
                  Built for classrooms: fast setup, readable UI, teacher-first
                  flows.
                </li>
              </ul>
            </div>
          </div>
        </section>

        <section className="grid gap-6 sm:grid-cols-3">
          {steps.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className={`group relative overflow-hidden rounded-2xl border border-border/80 bg-gradient-to-br ${item.tint} p-6 shadow-sm ring-1 ring-border/60`}
              >
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-card/90 text-primary shadow-sm ring-1 ring-border/70">
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <p className="text-sm font-semibold text-primary">
                    Step {item.step}
                  </p>
                </div>
                <h2 className="mt-4 text-lg font-semibold tracking-tight">
                  {item.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {item.body}
                </p>
              </div>
            );
          })}
        </section>
      </main>

      <footer className="border-t border-border/70 py-10 text-center text-sm text-muted-foreground">
        GeoQuiz · Sprint 1 · Built with Next.js & FastAPI
      </footer>
    </>
  );
}

export default function HomePage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const token = getAccessToken();
    setIsAuthenticated(!!token);
  }, []);

  const handleLogout = () => {
    clearSession();
    setIsAuthenticated(false);
    window.location.reload();
  };

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-20 border-b border-border/70 bg-card/60 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4">
          <Link
            href="/"
            className="flex items-center gap-2 text-lg font-semibold tracking-tight"
          >
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-md">
              <Globe2 className="h-5 w-5" aria-hidden />
            </span>
            GeoQuiz
          </Link>
          <div className="flex items-center gap-2">
            {isAuthenticated ? (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  nativeButton={false}
                  render={<Link href="/teacher/classrooms" />}
                >
                  Classrooms
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  nativeButton={false}
                  render={<Link href="/teacher/dashboard" />}
                >
                  Dashboard
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  type="button"
                  onClick={handleLogout}
                >
                  <LogOut className="mr-1 h-4 w-4" aria-hidden />
                  Log out
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  nativeButton={false}
                  render={<Link href="/student/login" />}
                >
                  Student login
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  nativeButton={false}
                  render={<Link href="/auth/login" />}
                >
                  Log in
                </Button>
                <Button
                  size="sm"
                  nativeButton={false}
                  render={<Link href="/auth/register" />}
                >
                  Sign up
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      {isAuthenticated ? <TeacherHomeView /> : <GuestHomeView />}
    </div>
  );
}
