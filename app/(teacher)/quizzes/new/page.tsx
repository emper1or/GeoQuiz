"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { QuizMap, type GeoObject } from "@/components/maps/quiz-map";
import { api } from "@/lib/api";
import { SiteShell } from "@/components/layouts/site-shell";
import type { QuizDetail } from "@/types/api";

type FormObject = {
  id?: string;
  name: string;
  latitude: number;
  longitude: number;
  error_radius_km: number;
  order_index: number;
};

export default function NewQuizPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [className, setClassName] = useState("");
  const [timeLimitSec, setTimeLimitSec] = useState(60);
  const [objects, setObjects] = useState<FormObject[]>([]);
  const [selectedName, setSelectedName] = useState("");
  const [selectedRadius, setSelectedRadius] = useState(50);
  const [pinMode, setPinMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mapObjects: GeoObject[] = objects.map((obj) => ({
    id: obj.id,
    name: obj.name,
    latitude: obj.latitude,
    longitude: obj.longitude,
    order_index: obj.order_index,
  }));

  const handleMapClick = (lat: number, lng: number) => {
    if (pinMode) {
      if (!selectedName.trim()) {
        alert("Введите название объекта перед привязкой к карте.");
        return;
      }
      const newObject: FormObject = {
        name: selectedName.trim(),
        latitude: lat,
        longitude: lng,
        error_radius_km: selectedRadius,
        order_index: objects.length,
      };
      setObjects((prev) => [...prev, newObject]);
      setSelectedName("");
      setSelectedRadius(50);
      setPinMode(false);
    }
  };

  const removeObject = (index: number) => {
    setObjects((prev) =>
      prev
        .filter((_, i) => i !== index)
        .map((obj, i) => ({ ...obj, order_index: i })),
    );
  };

  const updateObjectRadius = (index: number, radius: number) => {
    setObjects((prev) =>
      prev.map((obj, i) =>
        i === index ? { ...obj, error_radius_km: radius } : obj,
      ),
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Title is required");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const payload = {
        title: title.trim(),
        description: description.trim() || null,
        class_name: className.trim(),
        error_radius_km: 50, // fallback, not used anymore
        time_limit_sec: timeLimitSec,
        objects: objects,
      };

      const { data } = await api.post<QuizDetail>("/quizzes", payload);
      router.push(`/teacher/quizzes/${data.id}/edit`);
    } catch (err: unknown) {
      console.error("Failed to create quiz:", err);
      const detail = (err as { response?: { data?: { detail?: string } } })
        ?.response?.data?.detail;
      setError(detail || "Failed to create quiz");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SiteShell title="Create New Quiz">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="title" className="block text-sm font-medium mb-1.5">
              Title *
            </label>
            <input
              id="title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              placeholder="Geography Quiz"
              required
            />
          </div>
          <div>
            <label
              htmlFor="className"
              className="block text-sm font-medium mb-1.5"
            >
              Class
            </label>
            <input
              id="className"
              type="text"
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              placeholder="9A"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="description"
            className="block text-sm font-medium mb-1.5"
          >
            Description
          </label>
          <textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            rows={3}
            placeholder="Quiz description..."
          />
        </div>

        <div>
          <label
            htmlFor="timeLimit"
            className="block text-sm font-medium mb-1.5"
          >
            Time limit (sec)
          </label>
          <input
            id="timeLimit"
            type="number"
            min="10"
            value={timeLimitSec}
            onChange={(e) => setTimeLimitSec(Number(e.target.value))}
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        {/* Map section */}
        <div className="rounded-lg border border-border bg-card/50 p-4">
          <h3 className="text-lg font-heading font-semibold mb-3">
            Geographic Objects
          </h3>

          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label
                htmlFor="objName"
                className="block text-xs font-medium mb-1 text-muted-foreground"
              >
                Object name
              </label>
              <input
                id="objName"
                type="text"
                value={selectedName}
                onChange={(e) => setSelectedName(e.target.value)}
                placeholder="e.g. Moscow, Red Square"
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div className="w-32">
              <label
                htmlFor="objRadius"
                className="block text-xs font-medium mb-1 text-muted-foreground"
              >
                Radius (km)
              </label>
              <input
                id="objRadius"
                type="number"
                min="1"
                value={selectedRadius}
                onChange={(e) => setSelectedRadius(Number(e.target.value))}
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                if (!selectedName.trim()) {
                  alert("Введите название объекта");
                  return;
                }
                setPinMode(!pinMode);
              }}
              className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${
                pinMode
                  ? "bg-primary text-primary-foreground ring-2 ring-ring"
                  : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
              }`}
            >
              {pinMode ? "📍 Click on map..." : "📍 Pin to map"}
            </button>
          </div>

          <QuizMap
            objects={mapObjects}
            onMapClick={handleMapClick}
            height="450px"
            pinMode={pinMode}
          />

          {objects.length > 0 && (
            <div className="mt-4">
              <h4 className="text-sm font-medium mb-2">
                Added objects ({objects.length})
              </h4>
              <div className="space-y-2">
                {objects.map((obj, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-4 rounded-md border border-border bg-background p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{obj.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {obj.latitude.toFixed(4)}, {obj.longitude.toFixed(4)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <label
                        htmlFor={`radius-${index}`}
                        className="text-xs text-muted-foreground whitespace-nowrap"
                      >
                        Radius (km):
                      </label>
                      <input
                        id={`radius-${index}`}
                        type="number"
                        min="1"
                        value={obj.error_radius_km}
                        onChange={(e) =>
                          updateObjectRadius(index, Number(e.target.value))
                        }
                        className="w-20 rounded-md border border-border bg-background px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => removeObject(index)}
                      className="ml-auto rounded px-2 py-1 text-xs text-destructive hover:bg-destructive/10 transition-colors"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {error && (
          <div className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </div>
        )}

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="px-4 py-2 rounded-md border border-border bg-background hover:bg-muted transition-colors text-sm"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm"
          >
            {loading ? "Creating..." : "Create Quiz"}
          </button>
        </div>
      </form>
    </SiteShell>
  );
}
