"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import type { QuizListItem } from "@/types/api";

export default function TeacherDashboardPage() {
  const [items, setItems] = useState<QuizListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get<QuizListItem[]>("/quizzes");
      setItems(data);
    } catch {
      setError("Could not load quizzes. Try refreshing or signing in again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function removeQuiz(id: string) {
    if (!confirm("Delete this quiz? This cannot be undone.")) return;
    try {
      await api.delete(`/quizzes/${id}`);
      await load();
    } catch {
      setError("Failed to delete quiz.");
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">
            Your quizzes
          </h1>
          <p className="mt-2 text-muted-foreground">
            Create map-based checks, then launch a session when you are ready.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href="/teacher/sessions/new" />}
          >
            New session
          </Button>
          <Button
            nativeButton={false}
            render={<Link href="/teacher/quizzes/new" />}
          >
            <Plus className="mr-2 h-4 w-4" aria-hidden />
            New quiz
          </Button>
        </div>
      </div>

      {error ? <p className="mt-6 text-sm text-destructive">{error}</p> : null}

      <div className="mt-8 overflow-hidden rounded-2xl border border-border/80 bg-card/80 shadow-sm backdrop-blur">
        {loading ? (
          <p className="p-8 text-sm text-muted-foreground">Loading…</p>
        ) : items.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-muted-foreground">No quizzes yet.</p>
            <Button
              className="mt-4"
              nativeButton={false}
              render={<Link href="/teacher/quizzes/new" />}
            >
              Create your first quiz
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-border/80 bg-muted/40">
                <tr>
                  <th className="px-4 py-3 font-medium">Title</th>
                  <th className="px-4 py-3 font-medium">Class</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Objects</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((q) => (
                  <tr
                    key={q.id}
                    className="border-b border-border/60 last:border-0"
                  >
                    <td className="px-4 py-3 font-medium">{q.title}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {q.class_name || "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex rounded-full bg-secondary px-2 py-0.5 text-xs font-medium capitalize text-secondary-foreground">
                        {q.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {q.object_count}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          nativeButton={false}
                          render={
                            <Link href={`/teacher/quizzes/${q.id}/edit`} />
                          }
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden />
                          <span className="sr-only">Edit</span>
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          type="button"
                          onClick={() => void removeQuiz(q.id)}
                          aria-label="Delete quiz"
                        >
                          <Trash2
                            className="h-3.5 w-3.5 text-destructive"
                            aria-hidden
                          />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
