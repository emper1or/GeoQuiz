"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { QuizMap, type GeoObject } from "@/components/maps/quiz-map";
import { api } from "@/lib/api";
import type { QuizDetail } from "@/types/api";
import { SiteShell } from "@/components/layouts/site-shell";

export default function StudentQuizPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [quiz, setQuiz] = useState<QuizDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchQuiz() {
      try {
        setLoading(true);
        const { data } = await api.get<QuizDetail>(`/sessions/${id}/quiz`);
        setQuiz(data);
      } catch (err: unknown) {
        console.error("Failed to fetch quiz:", err);
        const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
        setError(detail || "Failed to load quiz");
      } finally {
        setLoading(false);
      }
    }

    if (id) {
      fetchQuiz();
    }
  }, [id]);

  const mapObjects: GeoObject[] =
    quiz?.objects.map((obj) => ({
      id: obj.id,
      name: obj.name,
      latitude: obj.latitude,
      longitude: obj.longitude,
      order_index: obj.order_index,
    })) || [];

  if (loading) {
    return (
      <SiteShell title="Loading quiz...">
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent" />
            <p className="mt-4 text-muted-foreground">Loading quiz...</p>
          </div>
        </div>
      </SiteShell>
    );
  }

  if (error || !quiz) {
    return (
      <SiteShell title="Quiz not found">
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
          <h1 className="text-2xl font-heading font-semibold text-destructive">
            Quiz not found
          </h1>
          <p className="text-muted-foreground">{error || "The quiz does not exist"}</p>
          <button
            onClick={() => router.push("/")}
            className="px-4 py-2 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Go home
          </button>
        </div>
      </SiteShell>
    );
  }

  return (
    <SiteShell title={quiz.title} description={quiz.description || undefined}>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-heading font-bold tracking-tight">{quiz.title}</h1>
          {quiz.description && (
            <p className="mt-2 text-muted-foreground">{quiz.description}</p>
          )}
          <div className="mt-3 flex gap-4 text-sm text-muted-foreground">
            <span>Class: {quiz.class_name || "—"}</span>
            <span>Error radius: {quiz.error_radius_km} km</span>
            <span>Time limit: {quiz.time_limit_sec} sec</span>
          </div>
        </div>

        <div>
          <h2 className="text-xl font-heading font-semibold mb-3">
            Map ({quiz.objects.length} object{quiz.objects.length !== 1 ? "s" : ""})
          </h2>
          <QuizMap objects={mapObjects} height="600px" />
        </div>

        <div className="rounded-lg border border-border bg-card/50 p-4">
          <h3 className="font-medium mb-3">Quiz Objects</h3>
          {quiz.objects.length === 0 ? (
            <p className="text-muted-foreground">No objects in this quiz yet.</p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {quiz.objects.map((obj) => (
                <div key={obj.id} className="rounded-md border border-border bg-background p-3">
                  <p className="font-medium">{obj.name}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {obj.latitude.toFixed(4)}, {obj.longitude.toFixed(4)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </SiteShell>
  );
}
