"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { SiteShell } from "@/components/layouts/site-shell";
import { api } from "@/lib/api";
import { getAccessToken } from "@/lib/auth";

export default function StudentJoinPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    // Check if user is authenticated
    const token = getAccessToken();
    setIsAuthenticated(!!token);
  }, []);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length !== 6) {
      setError("Session code must be 6 characters");
      return;
    }

    if (!isAuthenticated) {
      setError("Please sign in or register to join a session");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const { data } = await api.post(`/sessions/join/${code}`);
      // Redirect to quiz taking page
      router.push(`/quiz/${data.id}/take`);
    } catch (err: unknown) {
      console.error("Failed to join session:", err);
      const detail = (err as { response?: { data?: { detail?: string } } })
        ?.response?.data?.detail;
      setError(detail || "Failed to join session");
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <SiteShell title="Join a Session">
        <div className="space-y-4 text-center">
          <div className="rounded-lg border border-border bg-card/50 p-6">
            <p className="mb-2 text-lg font-medium">Sign in required</p>
            <p className="mb-4 text-muted-foreground">
              Enter the login credentials provided by your teacher
            </p>
            <Link
              href="/student/login"
              className="inline-block px-4 py-2.5 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors font-medium"
            >
              Student Login
            </Link>
          </div>
        </div>
      </SiteShell>
    );
  }

  return (
    <SiteShell title="Join a Session">
      <form onSubmit={handleJoin} className="space-y-4">
        <div>
          <label htmlFor="code" className="block text-sm font-medium mb-1.5">
            Session Code
          </label>
          <input
            id="code"
            type="text"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-center text-2xl font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-ring"
            placeholder="ABC123"
            autoFocus
          />
          <p className="mt-2 text-xs text-muted-foreground">
            Enter the 6-character code provided by your teacher
          </p>
        </div>

        {error && (
          <div className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading || code.length !== 6}
          className="w-full px-4 py-2.5 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
        >
          {loading ? "Joining..." : "Join Session"}
        </button>
      </form>
    </SiteShell>
  );
}
