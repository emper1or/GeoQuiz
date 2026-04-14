"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { QuizMap, type GeoObject } from "@/components/maps/quiz-map";
import { api } from "@/lib/api";
import { useSessionWS } from "@/hooks/use-session-ws";
import { toastSuccess, toastError, toastInfo } from "@/lib/toast";
import type { QuizDetail } from "@/types/api";

type SessionDetail = {
  id: string;
  quiz_id: string;
  code: string;
  status: string;
  started_at: string | null;
  ended_at: string | null;
};

export default function StudentQuizTakingPage() {
  const params = useParams();
  const router = useRouter();
  const sessionId = params.id as string;

  const [session, setSession] = useState<SessionDetail | null>(null);
  const [quiz, setQuiz] = useState<QuizDetail | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [submitted, setSubmitted] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPoint, setSelectedPoint] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // WebSocket for real-time updates
  const { isConnected, lastMessage } = useSessionWS(sessionId);

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        const sessionRes = await api.get<SessionDetail>(
          `/sessions/${sessionId}/info`,
        );
        const sess = sessionRes.data;
        setSession(sess);

        if (sess.status !== "active") {
          setError("Session is not active");
          return;
        }

        const quizRes = await api.get<QuizDetail>(
          `/sessions/${sessionId}/quiz`,
        );
        setQuiz(quizRes.data);
      } catch (err: unknown) {
        console.error("Failed to fetch:", err);
        const detail = (err as { response?: { data?: { detail?: string } } })
          ?.response?.data?.detail;
        setError(detail || "Failed to load quiz");
      } finally {
        setLoading(false);
      }
    }

    if (sessionId) {
      fetchData();
    }
  }, [sessionId]);

  // Handle WS messages
  useEffect(() => {
    if (!lastMessage) return;
    if (lastMessage.type === "answer_submitted") {
      setSubmitted((prev) =>
        new Set(prev).add(lastMessage.data.object_id as string),
      );
      if (lastMessage.data.is_correct) {
        toastSuccess("Correct!", "Great job!");
      } else {
        toastInfo(
          "Answer recorded",
          `Distance: ${(lastMessage.data.distance_km as number).toFixed(1)} km`,
        );
      }
    }
  }, [lastMessage]);

  const handleMapClick = useCallback((lat: number, lng: number) => {
    setSelectedPoint({ lat, lng });
  }, []);

  const handleSubmitAnswer = async () => {
    if (!selectedPoint || !quiz || !session) return;
    const currentObject = quiz.objects[currentIndex];
    if (!currentObject) return;

    setSubmitting(true);
    try {
      await api.post("/answers", {
        session_id: sessionId,
        object_id: currentObject.id,
        latitude: selectedPoint.lat,
        longitude: selectedPoint.lng,
      });
      setSubmitted((prev) => new Set(prev).add(currentObject.id));
      setSelectedPoint(null);
      toastSuccess("Answer submitted!");

      // Move to next object
      if (currentIndex < quiz.objects.length - 1) {
        setTimeout(() => setCurrentIndex((i) => i + 1), 1000);
      }
    } catch (err: unknown) {
      console.error("Failed to submit answer:", err);
      const detail = (err as { response?: { data?: { detail?: string } } })
        ?.response?.data?.detail;
      toastError("Error", detail || "Failed to submit answer");
    } finally {
      setSubmitting(false);
    }
  };

  const handleNext = () => {
    if (currentIndex < (quiz?.objects.length || 0) - 1) {
      setCurrentIndex((i) => i + 1);
      setSelectedPoint(null);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex((i) => i - 1);
      setSelectedPoint(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent" />
          <p className="mt-4 text-muted-foreground">Loading quiz...</p>
        </div>
      </div>
    );
  }

  if (error || !session || !quiz) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4 px-4">
        <h1 className="text-2xl font-heading font-semibold text-destructive">
          {error || "Quiz not found"}
        </h1>
        <button
          onClick={() => router.push("/")}
          className="px-4 py-2 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
        >
          Go home
        </button>
      </div>
    );
  }

  const currentObject = quiz.objects[currentIndex];
  const isSubmitted = currentObject ? submitted.has(currentObject.id) : false;

  // Don't show target location to students — they need to click on the map themselves
  const targetObjects: GeoObject[] = [];

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b border-border bg-background/95 backdrop-blur-sm px-4 py-3">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-lg font-heading font-bold">{quiz.title}</h1>
            <p className="text-xs text-muted-foreground">
              Session: {session.code} • Object {currentIndex + 1} of{" "}
              {quiz.objects.length}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`inline-block h-2 w-2 rounded-full ${isConnected ? "bg-green-500" : "bg-gray-400"}`}
            />
            <span className="text-xs text-muted-foreground">
              {isConnected ? "Connected" : "Disconnected"}
            </span>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main
        className="flex-1 flex flex-col lg:flex-row lg:h-[calc(100vh-60px)]"
        style={{ minHeight: "calc(100vh - 60px)" }}
      >
        {/* Map */}
        <div
          className="relative h-[55vh] min-h-[360px] flex-1 lg:h-full"
        >
          <QuizMap
            objects={targetObjects}
            onMapClick={isSubmitted ? undefined : handleMapClick}
            height="max(360px, 55vh)"
          />

          {/* Selected point marker */}
          {selectedPoint && (
            <div className="absolute bottom-4 left-4 bg-background/95 backdrop-blur-sm rounded-lg border border-border p-3 shadow-lg">
              <p className="text-xs font-medium">Selected point:</p>
              <p className="text-xs text-muted-foreground">
                {selectedPoint.lat.toFixed(4)}, {selectedPoint.lng.toFixed(4)}
              </p>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="w-full lg:w-80 border-l border-border bg-background p-4 space-y-4">
          {/* Current target */}
          <div className="rounded-lg border border-border bg-card/50 p-4">
            <h3 className="text-sm font-medium text-muted-foreground">
              Find this location:
            </h3>
            <p className="text-xl font-heading font-bold mt-1">
              {currentObject?.name || "—"}
            </p>
          </div>

          {/* Progress */}
          <div className="rounded-lg border border-border bg-card/50 p-4">
            <div className="flex justify-between text-sm mb-2">
              <span>Progress</span>
              <span>
                {submitted.size}/{quiz.objects.length}
              </span>
            </div>
            <div className="w-full bg-muted rounded-full h-2">
              <div
                className="bg-primary h-2 rounded-full transition-all"
                style={{
                  width: `${(submitted.size / quiz.objects.length) * 100}%`,
                }}
              />
            </div>
          </div>

          {/* Submitted list */}
          <div className="rounded-lg border border-border bg-card/50 p-4">
            <h3 className="text-sm font-medium mb-2">Objects</h3>
            <div className="space-y-1.5">
              {quiz.objects.map((obj, i) => (
                <div
                  key={obj.id}
                  className={`flex items-center gap-2 text-sm p-2 rounded ${
                    i === currentIndex ? "bg-primary/10" : ""
                  }`}
                >
                  <span
                    className={`inline-block h-2 w-2 rounded-full ${
                      submitted.has(obj.id)
                        ? "bg-green-500"
                        : "bg-muted-foreground/30"
                    }`}
                  />
                  <span
                    className={
                      submitted.has(obj.id) ? "line-through opacity-60" : ""
                    }
                  >
                    {obj.name}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="space-y-2">
            <div className="flex gap-2">
              <button
                onClick={handlePrev}
                disabled={currentIndex === 0}
                className="flex-1 px-3 py-2 rounded-md border border-border bg-background hover:bg-muted text-sm disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Previous
              </button>
              <button
                onClick={handleNext}
                disabled={currentIndex >= quiz.objects.length - 1}
                className="flex-1 px-3 py-2 rounded-md border border-border bg-background hover:bg-muted text-sm disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Next
              </button>
            </div>

            {!isSubmitted && selectedPoint && (
              <button
                onClick={handleSubmitAnswer}
                disabled={submitting}
                className="w-full px-4 py-2.5 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium text-sm"
              >
                {submitting ? "Submitting..." : "Submit Answer"}
              </button>
            )}

            {isSubmitted && (
              <div className="text-center py-2 text-sm text-green-600 font-medium">
                ✓ Answer submitted
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
