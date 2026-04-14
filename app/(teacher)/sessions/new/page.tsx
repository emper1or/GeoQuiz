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
      } catch (err) {
        console.error("Failed to fetch quizzes:", err);
        setError("Failed to load quizzes");
      } finally {
        setLoading(false);
      }
    }
    fetchQuizzes();
  }, []);

  const generateCode = (): string => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";
    for (let i = 0; i < 6; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
  };

  const handleCreate = async (quizId: string) => {
    setCreating(quizId);
    setError(null);

    const code = generateCode();

    try {
      const { data } = await api.post("/sessions", { quiz_id: quizId, code });
      router.push(`/teacher/sessions/${data.id}`);
    } catch (err: unknown) {
      console.error("Failed to create session:", err);
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setError(detail || "Failed to create session");
    } finally {
      setCreating(null);
    }
  };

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
        {error && (
          <div className="rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        )}

        {quizzes.length === 0 ? (
          <div className="rounded-lg border border-border bg-card/50 p-6 text-center">
            <p className="text-lg font-medium mb-2">No quizzes yet</p>
            <p className="text-muted-foreground mb-4">
              Create a quiz first, then you can start a session for your students.
            </p>
            <button
              onClick={() => router.push("/teacher/quizzes/new")}
              className="px-4 py-2 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors text-sm"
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
                  onClick={() => handleCreate(quiz.id)}
                  disabled={creating !== null}
                  className="w-full flex items-center justify-between rounded-lg border border-border bg-card/50 p-4 hover:bg-card transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-left"
                >
                  <div>
                    <p className="font-medium">{quiz.title}</p>
                    <p className="text-sm text-muted-foreground">
                      {quiz.object_count} object{quiz.object_count !== 1 ? "s" : ""}
                      {quiz.class_name ? ` • ${quiz.class_name}` : ""}
                    </p>
                  </div>
                  {creating === quiz.id ? (
                    <div className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-solid border-primary border-r-transparent" />
                  ) : (
                    <span className="text-sm text-primary font-medium">Start Session →</span>
                  )}
                </button>
              ))}
            </div>
          </>
        )}

        <button
          onClick={() => router.back()}
          className="text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          ← Back
        </button>
      </div>
    </SiteShell>
  );
}
