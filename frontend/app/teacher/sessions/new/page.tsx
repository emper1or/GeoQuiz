"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { SiteShell } from "@/components/layouts/site-shell";
import { api } from "@/lib/api";
import type { QuizListItem } from "@/types/api";

export default function NewSessionPage() {
  const router = useRouter();
  const [quizzes, setQuizzes] = useState<QuizListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchQuizzes() {
      try {
        const { data } = await api.get<QuizListItem[]>("/quizzes");
        setQuizzes(data);
      } catch (err: unknown) {
        const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
        setError(detail || "Failed to load quizzes");
      } finally {
        setLoading(false);
      }
    }

    void fetchQuizzes();
  }, []);

  function generateCode(): string {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";
    for (let i = 0; i < 6; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
  }

  async function handleCreate(quizId: string) {
    setCreating(quizId);
    setError(null);

    try {
      const { data } = await api.post<{ id: string }>("/sessions", {
        quiz_id: quizId,
        code: generateCode(),
      });
      router.push(`/teacher/sessions/${data.id}`);
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setError(detail || "Failed to create session");
    } finally {
      setCreating(null);
    }
  }

  if (loading) {
    return (
      <SiteShell title="Loading...">
        <div className="flex items-center justify-center py-12">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent" />
        </div>
      </SiteShell>
    );
  }

  return (
    <SiteShell title="Start a Session">
      <div className="space-y-6">
        {error ? (
          <div className="rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        ) : null}

        {quizzes.length === 0 ? (
          <div className="rounded-lg border border-border bg-card/50 p-6 text-center">
            <p className="mb-2 text-lg font-medium">No quizzes yet</p>
            <p className="mb-4 text-muted-foreground">
              Create a quiz first, then you can start a session for your students.
            </p>
            <button
              onClick={() => router.push("/teacher/quizzes/new")}
              className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Create Quiz
            </button>
          </div>
        ) : (
          <>
            <p className="text-muted-foreground">
              Select a quiz to start a session. Students will join using a 6-character code.
            </p>
            <div className="space-y-3">
              {quizzes.map((quiz) => (
                <button
                  key={quiz.id}
                  onClick={() => void handleCreate(quiz.id)}
                  disabled={creating !== null}
                  className="flex w-full items-center justify-between rounded-lg border border-border bg-card/50 p-4 text-left transition-colors hover:bg-card disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <div>
                    <p className="font-medium">{quiz.title}</p>
                    <p className="text-sm text-muted-foreground">
                      {quiz.object_count} object{quiz.object_count !== 1 ? "s" : ""}
                      {quiz.class_name ? ` - ${quiz.class_name}` : ""}
                    </p>
                  </div>
                  {creating === quiz.id ? (
                    <div className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-solid border-primary border-r-transparent" />
                  ) : (
                    <span className="text-sm font-medium text-primary">Start Session</span>
                  )}
                </button>
              ))}
            </div>
          </>
        )}

        <button
          onClick={() => router.back()}
          className="text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          Back
        </button>
      </div>
    </SiteShell>
  );
}
