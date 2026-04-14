"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SiteShell } from "@/components/layouts/site-shell";
import { api } from "@/lib/api";
import type { QuizListItem } from "@/types/api";

type SessionOut = {
  id: string;
  quiz_id: string;
  teacher_id: string;
  code: string;
  status: string;
  started_at: string | null;
  ended_at: string | null;
  created_at: string;
};

export default function TeacherDashboard() {
  const router = useRouter();
  const [quizzes, setQuizzes] = useState<QuizListItem[]>([]);
  const [sessions, setSessions] = useState<SessionOut[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const [quizzesRes, sessionsRes] = await Promise.all([
          api.get<QuizListItem[]>("/quizzes"),
          api.get<SessionOut[]>("/sessions"),
        ]);
        setQuizzes(quizzesRes.data);
        setSessions(sessionsRes.data);
      } catch (err) {
        console.error("Failed to fetch dashboard data:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const handleNewSession = async (quizId: string) => {
    // Generate a random 6-char code
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";
    for (let i = 0; i < 6; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }

    try {
      const { data } = await api.post<SessionOut>("/sessions", {
        quiz_id: quizId,
        code,
      });
      router.push(`/teacher/sessions/${data.id}`);
    } catch (err: unknown) {
      console.error("Failed to create session:", err);
      const detail = (err as { response?: { data?: { detail?: string } } })
        ?.response?.data?.detail;
      alert(`Failed to create session: ${detail || "Unknown error"}`);
    }
  };

  if (loading) {
    return (
      <SiteShell title="Loading dashboard...">
        <div className="flex items-center justify-center py-12">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent" />
        </div>
      </SiteShell>
    );
  }

  return (
    <SiteShell title="Teacher Dashboard">
      <div className="space-y-8">
        {/* Actions */}
        <div className="flex gap-3">
          <Link
            href="/teacher/quizzes/new"
            className="px-4 py-2 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 text-sm font-medium transition-colors"
          >
            New Quiz
          </Link>
          <Link
            href="/teacher/sessions/new"
            className="px-4 py-2 rounded-md border border-border bg-background hover:bg-muted text-sm font-medium transition-colors"
          >
            Start Session
          </Link>
        </div>

        {/* Sessions */}
        <div className="rounded-lg border border-border bg-card/50 p-4">
          <h3 className="text-lg font-heading font-semibold mb-3">
            Recent Sessions
          </h3>
          {sessions.length === 0 ? (
            <p className="text-muted-foreground">
              No sessions yet. Create a quiz first!
            </p>
          ) : (
            <div className="space-y-2">
              {sessions.slice(0, 5).map((session) => (
                <Link
                  key={session.id}
                  href={`/teacher/sessions/${session.id}`}
                  className="flex items-center justify-between rounded-md border border-border bg-background p-3 hover:bg-muted transition-colors block"
                >
                  <div>
                    <p className="font-medium">
                      Code:{" "}
                      <span className="font-mono text-primary">
                        {session.code}
                      </span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(session.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-medium px-2 py-1 rounded-full ${
                      session.status === "active"
                        ? "bg-green-100 text-green-700"
                        : session.status === "ended"
                          ? "bg-gray-100 text-gray-600"
                          : "bg-amber-100 text-amber-700"
                    }`}
                  >
                    {session.status}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Quizzes */}
        <div className="rounded-lg border border-border bg-card/50 p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-heading font-semibold">My Quizzes</h3>
            <Link
              href="/teacher/quizzes/new"
              className="text-sm text-primary hover:underline"
            >
              + New
            </Link>
          </div>
          {quizzes.length === 0 ? (
            <p className="text-muted-foreground">
              No quizzes yet. Create your first quiz!
            </p>
          ) : (
            <div className="space-y-2">
              {quizzes.map((quiz) => (
                <div
                  key={quiz.id}
                  className="flex items-center justify-between rounded-md border border-border bg-background p-3"
                >
                  <div>
                    <p className="font-medium">{quiz.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {quiz.object_count} object
                      {quiz.object_count !== 1 ? "s" : ""} •{" "}
                      {quiz.class_name || "No class"}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleNewSession(quiz.id)}
                      className="px-3 py-1.5 rounded-md bg-primary/10 text-primary hover:bg-primary/20 text-xs font-medium transition-colors"
                    >
                      Start Session
                    </button>
                    <Link
                      href={`/teacher/quizzes/${quiz.id}/edit`}
                      className="px-3 py-1.5 rounded-md border border-border bg-background hover:bg-muted text-xs transition-colors"
                    >
                      Edit
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </SiteShell>
  );
}
