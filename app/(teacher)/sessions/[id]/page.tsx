"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { SiteShell } from "@/components/layouts/site-shell";
import { api } from "@/lib/api";
import { useSessionWS } from "@/hooks/use-session-ws";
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

  // WebSocket for real-time student updates
  const { lastMessage } = useSessionWS(sessionId);

  useEffect(() => {
    if (!lastMessage) return;
    if (lastMessage.type === "student_joined") {
      const d = lastMessage.data;
      toastInfo("Student joined", `${d.first_name} ${d.last_name} connected`);
      fetchData(); // Refresh students list
    }
  }, [lastMessage]);

  const fetchData = useCallback(async () => {
    try {
      const [sessionRes, studentsRes] = await Promise.all([
        api.get<SessionDetail>(`/sessions/${sessionId}`),
        api.get<StudentEntry[]>(`/sessions/${sessionId}/students`),
      ]);
      setSession(sessionRes.data);
      setStudents(studentsRes.data);
    } catch (err: unknown) {
      console.error("Failed to fetch session:", err);
      const detail = (err as { response?: { data?: { detail?: string } } })
        ?.response?.data?.detail;
      setError(detail || "Failed to load session");
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    if (sessionId) {
      fetchData();
    }
  }, [sessionId]);

  const handleStart = async () => {
    try {
      await api.post(`/sessions/${sessionId}/start`);
      fetchData();
    } catch (err: unknown) {
      console.error("Failed to start session:", err);
      alert("Failed to start session");
    }
  };

  const handleEnd = async () => {
    try {
      await api.post(`/sessions/${sessionId}/end`);
      fetchData();
    } catch (err: unknown) {
      console.error("Failed to end session:", err);
      alert("Failed to end session");
    }
  };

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
          className="mt-4 px-4 py-2 rounded-md bg-primary text-primary-foreground text-sm"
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
        {/* Session Info */}
        <div className="rounded-lg border border-border bg-card/50 p-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-heading font-semibold">
                Session Code:{" "}
                <span className="font-mono text-2xl text-primary">
                  {session.code}
                </span>
              </h2>
              <p className={`mt-1 text-sm font-medium ${statusColor}`}>
                Status: {session.status}
              </p>
              {session.quiz_title && (
                <p className="mt-2 text-sm text-muted-foreground">
                  Quiz: {session.quiz_title}
                </p>
              )}
            </div>
            <div className="flex gap-2">
              {session.status === "pending" && (
                <button
                  onClick={handleStart}
                  className="px-4 py-2 rounded-md bg-green-600 text-white hover:bg-green-700 text-sm transition-colors"
                >
                  Start Session
                </button>
              )}
              {session.status === "active" && (
                <button
                  onClick={handleEnd}
                  className="px-4 py-2 rounded-md bg-destructive text-destructive-foreground hover:bg-destructive/90 text-sm transition-colors"
                >
                  End Session
                </button>
              )}
              <button
                onClick={() =>
                  router.push(`/teacher/sessions/${sessionId}/results`)
                }
                className="px-4 py-2 rounded-md border border-border bg-background hover:bg-muted text-sm transition-colors"
              >
                View Results
              </button>
            </div>
          </div>
        </div>

        {/* Students */}
        <div className="rounded-lg border border-border bg-card/50 p-4">
          <h3 className="text-lg font-heading font-semibold mb-3">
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
                    <p className="text-xs text-muted-foreground">
                      {student.email}
                    </p>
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

        {/* Share code */}
        <div className="rounded-lg border border-border bg-accent/20 p-4 text-center">
          <p className="text-sm text-accent-foreground">
            Share this code with students:{" "}
            <span className="font-mono text-lg font-bold">{session.code}</span>
          </p>
        </div>
      </div>
    </SiteShell>
  );
}
