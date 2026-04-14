"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

import { SiteShell } from "@/components/layouts/site-shell";
import { api } from "@/lib/api";

type AnswerResult = {
  id: string;
  session_id: string;
  student_id: string;
  student_email: string;
  student_name: string;
  object_id: string;
  object_name: string;
  latitude: number;
  longitude: number;
  distance_km: number;
  is_correct: boolean;
  submitted_at: string;
};

type StudentSummary = {
  user_id: string;
  email: string;
  first_name: string;
  last_name: string;
  total_answers: number;
  correct_answers: number;
  avg_distance_km: number;
  best_distance_km: number;
  worst_distance_km: number;
};

type SessionResults = {
  session_id: string;
  session_code: string;
  quiz_title: string;
  status: string;
  total_students: number;
  total_objects: number;
  answers: AnswerResult[];
  student_summaries: StudentSummary[];
};

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/v1$/, "") || "http://localhost:8000";

export default function SessionResultsPage() {
  const params = useParams();
  const router = useRouter();
  const sessionId = params.id as string;

  const [results, setResults] = useState<SessionResults | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchResults() {
      try {
        setLoading(true);
        const { data } = await api.get<SessionResults>(`/sessions/${sessionId}/results`);
        setResults(data);
      } catch (err: unknown) {
        const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
        setError(detail || "Failed to load results");
      } finally {
        setLoading(false);
      }
    }

    if (sessionId) {
      void fetchResults();
    }
  }, [sessionId]);

  function handleExportCSV() {
    window.open(`${API_BASE}/api/v1/sessions/${sessionId}/results/export`, "_blank");
  }

  if (loading) {
    return (
      <SiteShell title="Loading results...">
        <div className="flex items-center justify-center py-12">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent" />
        </div>
      </SiteShell>
    );
  }

  if (error || !results) {
    return (
      <SiteShell title="Results not found">
        <p className="text-muted-foreground">{error || "Results not found"}</p>
        <button
          onClick={() => router.push(`/teacher/sessions/${sessionId}`)}
          className="mt-4 rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground"
        >
          Back to Session
        </button>
      </SiteShell>
    );
  }

  return (
    <SiteShell title={`Results: ${results.quiz_title}`}>
      <div className="space-y-6">
        <div className="rounded-lg border border-border bg-card/50 p-4">
          <div className="grid gap-4 sm:grid-cols-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-primary">{results.session_code}</p>
              <p className="text-xs text-muted-foreground">Session Code</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold">{results.total_students}</p>
              <p className="text-xs text-muted-foreground">Students</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold">{results.total_objects}</p>
              <p className="text-xs text-muted-foreground">Objects</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold">{results.status}</p>
              <p className="text-xs text-muted-foreground">Status</p>
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-border bg-card/50 p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-lg font-heading font-semibold">Student Results</h3>
            <button
              onClick={handleExportCSV}
              className="rounded-md border border-border bg-background px-3 py-1.5 text-sm transition-colors hover:bg-muted"
            >
              Export CSV
            </button>
          </div>
          {results.student_summaries.length === 0 ? (
            <p className="text-muted-foreground">No results yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="px-3 py-2 text-left font-medium text-muted-foreground">Student</th>
                    <th className="px-3 py-2 text-center font-medium text-muted-foreground">Answers</th>
                    <th className="px-3 py-2 text-center font-medium text-muted-foreground">Correct</th>
                    <th className="px-3 py-2 text-center font-medium text-muted-foreground">Avg Dist.</th>
                    <th className="px-3 py-2 text-center font-medium text-muted-foreground">Best</th>
                    <th className="px-3 py-2 text-center font-medium text-muted-foreground">Worst</th>
                  </tr>
                </thead>
                <tbody>
                  {results.student_summaries.map((s) => (
                    <tr key={s.user_id} className="border-b border-border/50">
                      <td className="px-3 py-2">
                        <p className="font-medium">
                          {s.first_name} {s.last_name}
                        </p>
                        <p className="text-xs text-muted-foreground">{s.email}</p>
                      </td>
                      <td className="px-3 py-2 text-center">{s.total_answers}</td>
                      <td className="px-3 py-2 text-center">
                        <span className={s.correct_answers === results.total_objects ? "text-green-600" : ""}>
                          {s.correct_answers}/{results.total_objects}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-center">{s.avg_distance_km} km</td>
                      <td className="px-3 py-2 text-center text-green-600">{s.best_distance_km} km</td>
                      <td className="px-3 py-2 text-center text-destructive">{s.worst_distance_km} km</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="rounded-lg border border-border bg-card/50 p-4">
          <h3 className="mb-3 text-lg font-heading font-semibold">All Answers</h3>
          {results.answers.length === 0 ? (
            <p className="text-muted-foreground">No answers submitted yet.</p>
          ) : (
            <div className="space-y-2">
              {results.answers.map((answer) => (
                <div
                  key={answer.id}
                  className="flex items-center justify-between rounded-md border border-border bg-background p-3"
                >
                  <div>
                    <p className="font-medium">{answer.student_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {answer.object_name} - {answer.latitude.toFixed(4)}, {answer.longitude.toFixed(4)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className={`text-sm font-medium ${answer.is_correct ? "text-green-600" : "text-destructive"}`}>
                      {answer.distance_km} km {answer.is_correct ? "OK" : "X"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(answer.submitted_at).toLocaleTimeString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <button
          onClick={() => router.push(`/teacher/sessions/${results.session_id}`)}
          className="rounded-md border border-border bg-background px-4 py-2 text-sm transition-colors hover:bg-muted"
        >
          Back to Session
        </button>
      </div>
    </SiteShell>
  );
}
