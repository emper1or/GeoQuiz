"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { SiteShell } from "@/components/layouts/site-shell";
import { api } from "@/lib/api";
import { setSession } from "@/lib/auth";

type StudentLoginResponse = {
  access_token: string;
  refresh_token: string;
  student_id: string;
  first_name: string;
  last_name: string;
  classroom_id: string;
  classroom_name: string;
};

export default function StudentLoginPage() {
  const router = useRouter();
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!login.trim() || !password.trim()) {
      setError("Please enter both login and password");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const { data } = await api.post<StudentLoginResponse>(
        "/classrooms/login",
        {
          login: login.trim(),
          password,
        },
      );

      // Save tokens
      setSession(data.access_token, data.refresh_token);

      // Redirect to join session page
      router.push("/join");
    } catch (err: unknown) {
      console.error("Failed to login:", err);
      const detail = (err as { response?: { data?: { detail?: string } } })
        ?.response?.data?.detail;
      setError(detail || "Failed to login. Check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SiteShell
      title="Student Login"
      description="Enter your credentials provided by your teacher"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="login" className="block text-sm font-medium mb-1.5">
            Login
          </label>
          <input
            id="login"
            type="text"
            value={login}
            onChange={(e) => setLogin(e.target.value.toLowerCase())}
            className="w-full rounded-md border border-border bg-background px-3 py-2 font-mono focus:outline-none focus:ring-2 focus:ring-ring"
            placeholder="e.g. ivan.ivanov"
            autoFocus
          />
        </div>

        <div>
          <label
            htmlFor="password"
            className="block text-sm font-medium mb-1.5"
          >
            Password
          </label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-md border border-border bg-background px-3 py-2 font-mono focus:outline-none focus:ring-2 focus:ring-ring"
            placeholder="Your password"
          />
        </div>

        {error && (
          <div className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full px-4 py-2.5 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
        >
          {loading ? "Signing in..." : "Sign In"}
        </button>

        <p className="text-center text-xs text-muted-foreground">
          Don&apos;t have credentials? Contact your teacher.
        </p>
      </form>
    </SiteShell>
  );
}
