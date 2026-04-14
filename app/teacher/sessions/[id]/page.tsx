"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

import { SiteShell } from "@/components/layouts/site-shell";
import { useSessionWS } from "@/hooks/use-session-ws";
import { api } from "@/lib/api";
import { toastInfo } from "@/lib/toast";

type SessionDetail = {
  id: string;
  quiz_id: string;
  teacher_id: string;
  code: string;
  status: string;
  started_at: string | null;
  ended_at: string | null;
  created_at: string;
  quiz_title?: string;
  student_count: number;
};

type StudentEntry = {
  id: string;
  session_id: string;
  user_id: string;
  email: string;
  first_name: string;
  last_name: string;
  joined_at: string;
  is_connected: boolean;
};

export default function SessionLaunchPage() {
  const params = useParams();
  const router = useRouter();
  const sessionId = params.id as string;

  const [session, setSession] = useState<SessionDetail | null>(null);
  const [students, setStudents] = useState<StudentEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { lastMessage } = useSessionWS(sessionId);

  const fetchData = useCallback(async () => {
    try {
      const [sessionRes, studentsRes] = await Promise.all([
        api.get<SessionDetail>(`/sessions/${sessionId}`),
        api.get<StudentEntry[]>(`/sessions/${sessionId}/students`),
      ]);
      setSession(sessionRes.data);
      setStudents(studentsRes.data);
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setError(detail || "Failed to load session");
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    if (sessionId) {
      void fetchData();
    }
  }, [fetchData, sessionId]);

  useEffect(() => {
    if (!lastMessage || lastMessage.type !== "student_joined") return;
    const d = lastMessage.data;
    toastInfo("Student joined", `${d.first_name} ${d.last_name} connected`);
    void fetchData();
  }, [fetchData, lastMessage]);

  async function handleStart() {
    try {
      await api.post(`/sessions/${sessionId}/start`);
      await fetchData();
    } catch {
      setError("Failed to start session");
    }
  }

  async function handleEnd() {
    try {
      await api.post(`/sessions/${sessionId}/end`);
      await fetchData();
    } catch {
      setError("Failed to end session");
    }
  }

  if (loading) {
    return (
      <SiteShell title="Loading session...">
        <div className="flex items-center justify-center py-12">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent" />
        </div>
      </SiteShell>
    );
  }

  if (error || !session) {
    return (
      <SiteShell title="Session not found">
        <p className="text-muted-foreground">{error || "Session not found"}</p>
        <button
          onClick={() => router.push("/teacher/dashboard")}
          className="mt-4 rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground"
        >
          Back to Dashboard
        </button>
      </SiteShell>
    );
  }

  const statusColor =
    session.status === "active"
      ? "text-green-600"
      : session.status === "ended"
        ? "text-gray-500"
        : "text-amber-600";

  return (
    <SiteShell title={`Session: ${session.code}`}>
      <div className="space-y-6">
        <div className="rounded-lg border border-border bg-card/50 p-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-heading font-semibold">
                Session Code: <span className="font-mono text-2xl text-primary">{session.code}</span>
              </h2>
              <p className={`mt-1 text-sm font-medium ${statusColor}`}>Status: {session.status}</p>
              {session.quiz_title ? (
                <p className="mt-2 text-sm text-muted-foreground">Quiz: {session.quiz_title}</p>
              ) : null}
            </div>
            <div className="flex gap-2">
              {session.status === "pending" ? (
                <button
                  onClick={() => void handleStart()}
                  className="rounded-md bg-green-600 px-4 py-2 text-sm text-white transition-colors hover:bg-green-700"
                >
                  Start Session
                </button>
              ) : null}
              {session.status === "active" ? (
                <button
                  onClick={() => void handleEnd()}
                  className="rounded-md bg-destructive px-4 py-2 text-sm text-destructive-foreground transition-colors hover:bg-destructive/90"
                >
                  End Session
                </button>
              ) : null}
              <button
                onClick={() => router.push(`/teacher/sessions/${sessionId}/results`)}
                className="rounded-md border border-border bg-background px-4 py-2 text-sm transition-colors hover:bg-muted"
              >
                View Results
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-border bg-card/50 p-4">
          <h3 className="mb-3 text-lg font-heading font-semibold">
            Connected Students ({students.length})
          </h3>
          {students.length === 0 ? (
            <p className="text-muted-foreground">
              {session.status === "pending"
                ? "Start the session to allow students to join."
                : "No students have joined yet."}
            </p>
          ) : (
            <div className="space-y-2">
              {students.map((student) => (
                <div
                  key={student.id}
                  className="flex items-center justify-between rounded-md border border-border bg-background p-3"
                >
                  <div>
                    <p className="font-medium">
                      {student.first_name} {student.last_name}
                    </p>
                    <p className="text-xs text-muted-foreground">{student.email}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-block h-2.5 w-2.5 rounded-full ${
                        student.is_connected ? "bg-green-500" : "bg-gray-400"
                      }`}
                    />
                    <span className="text-xs text-muted-foreground">
                      {student.is_connected ? "Connected" : "Disconnected"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-lg border border-border bg-accent/20 p-4 text-center">
          <p className="text-sm text-accent-foreground">
            Share this code with students: <span className="font-mono text-lg font-bold">{session.code}</span>
          </p>
        </div>
      </div>
    </SiteShell>
  );
}
