"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Plus, Trash2, MapPin } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { QuizMap, type GeoObject } from "@/components/maps/quiz-map";
import { api } from "@/lib/api";
import type { QuizDetail } from "@/types/api";

type Row = {
  id?: string;
  name: string;
  latitude: number | null;
  longitude: number | null;
  error_radius_km: number;
};

export default function EditQuizPage() {
  const params = useParams();
  const router = useRouter();
  const id = String(params.id ?? "");

  const [loaded, setLoaded] = useState(false);
  const [title, setTitle] = useState("");
  const [className, setClassName] = useState("");
  const [description, setDescription] = useState("");
  const [timeLimit, setTimeLimit] = useState("60");
  const [status, setStatus] = useState("draft");
  const [rows, setRows] = useState<Row[]>([]);
  const [selectedName, setSelectedName] = useState("");
  const [selectedRadius, setSelectedRadius] = useState(50);
  const [pinMode, setPinMode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const mapObjects: GeoObject[] = rows
    .filter((r) => r.latitude !== null && r.longitude !== null)
    .map((r) => ({
      id: r.id,
      name: r.name,
      latitude: r.latitude!,
      longitude: r.longitude!,
    }));

  const load = useCallback(async () => {
    setError(null);
    try {
      const { data } = await api.get<QuizDetail>(`/quizzes/${id}`);
      setTitle(data.title);
      setClassName(data.class_name);
      setDescription(data.description ?? "");
      setTimeLimit(String(data.time_limit_sec));
      setStatus(data.status);
      if (data.objects.length === 0) {
        setRows([]);
      } else {
        setRows(
          data.objects
            .slice()
            .sort((a, b) => a.order_index - b.order_index)
            .map((o) => ({
              id: o.id,
              name: o.name,
              latitude: o.latitude,
              longitude: o.longitude,
              error_radius_km: o.error_radius_km ?? 50,
            })),
        );
      }
      setLoaded(true);
    } catch {
      setError("Quiz not found or you do not have access.");
      setLoaded(true);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  function addRow() {
    setRows((r) => [
      ...r,
      { name: "", latitude: null, longitude: null, error_radius_km: 50 },
    ]);
  }

  function removeRow(index: number) {
    setRows((r) => (r.length === 1 ? [] : r.filter((_, i) => i !== index)));
  }

  const handleMapClick = (lat: number, lng: number) => {
    if (pinMode) {
      if (!selectedName.trim()) {
        alert("Введите название объекта перед привязкой к карте.");
        return;
      }
      setRows((prev) => [
        ...prev,
        {
          name: selectedName.trim(),
          latitude: lat,
          longitude: lng,
          error_radius_km: selectedRadius,
        },
      ]);
      setSelectedName("");
      setSelectedRadius(50);
      setPinMode(false);
    }
  };

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const objects = rows
        .filter(
          (row) =>
            row.name.trim() && row.latitude !== null && row.longitude !== null,
        )
        .map((row, i) => ({
          name: row.name.trim(),
          latitude: row.latitude!,
          longitude: row.longitude!,
          error_radius_km: row.error_radius_km,
          order_index: i,
        }));
      for (const o of objects) {
        if (Number.isNaN(o.latitude) || Number.isNaN(o.longitude)) {
          setError("Each object needs valid latitude and longitude numbers.");
          setLoading(false);
          return;
        }
      }
      await api.put(`/quizzes/${id}`, {
        title: title.trim(),
        class_name: className.trim(),
        description: description.trim() || null,
        error_radius_km: 50, // fallback, not used anymore
        time_limit_sec: Number(timeLimit) || 60,
        status,
        objects,
      });
      router.push("/teacher/dashboard");
      router.refresh();
    } catch (err: unknown) {
      const raw = (
        err as { response?: { data?: { detail?: string | string[] } } }
      )?.response?.data?.detail;
      const msg = Array.isArray(raw) ? raw.join(", ") : raw;
      setError(typeof msg === "string" ? msg : "Could not save quiz.");
    } finally {
      setLoading(false);
    }
  }

  if (!loaded) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-16 text-sm text-muted-foreground">
        Loading…
      </div>
    );
  }

  if (error && !title) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-16">
        <p className="text-destructive">{error}</p>
        <Button
          className="mt-4"
          nativeButton={false}
          render={<Link href="/teacher/dashboard" />}
        >
          Back to dashboard
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <div className="mb-8 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Edit quiz</h1>
          <p className="mt-2 text-muted-foreground">
            Update details and map objects, then save.
          </p>
        </div>
        <Button
          variant="outline"
          nativeButton={false}
          render={<Link href="/teacher/dashboard" />}
        >
          Dashboard
        </Button>
      </div>

      <form className="space-y-8" onSubmit={onSubmit}>
        <Card className="border-border/80 bg-card/80 shadow-sm backdrop-blur">
          <CardHeader>
            <CardTitle>Basics</CardTitle>
            <CardDescription>
              Shown to you when managing sessions.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="className">Class name</Label>
              <Input
                id="className"
                value={className}
                onChange={(e) => setClassName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description (optional)</Label>
              <textarea
                id="description"
                className="min-h-[96px] w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm shadow-sm outline-none ring-offset-background placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="limit">Time limit (sec)</Label>
                <Input
                  id="limit"
                  type="number"
                  min={1}
                  value={timeLimit}
                  onChange={(e) => setTimeLimit(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <select
                  id="status"
                  className="h-8 w-full rounded-lg border border-input bg-transparent px-2 text-sm shadow-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="draft">draft</option>
                  <option value="published">published</option>
                  <option value="archived">archived</option>
                </select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Map-based object creation */}
        <Card className="border-border/80 bg-card/80 shadow-sm backdrop-blur">
          <CardHeader>
            <CardTitle>Geographic objects</CardTitle>
            <CardDescription>
              Enter a name and radius, then click &quot;Pin to map&quot; and
              click on the map to place the object. You can also adjust the
              radius per object below.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <Label htmlFor="objName">Object name</Label>
                <Input
                  id="objName"
                  value={selectedName}
                  onChange={(e) => setSelectedName(e.target.value)}
                  placeholder="e.g. Moscow, Red Square"
                />
              </div>
              <div className="w-32">
                <Label htmlFor="objRadius">Radius (km)</Label>
                <Input
                  id="objRadius"
                  type="number"
                  min={1}
                  value={selectedRadius}
                  onChange={(e) => setSelectedRadius(Number(e.target.value))}
                />
              </div>
              <Button
                type="button"
                variant={pinMode ? "default" : "outline"}
                size="sm"
                onClick={() => {
                  if (!selectedName.trim()) {
                    alert("Введите название объекта");
                    return;
                  }
                  setPinMode(!pinMode);
                }}
              >
                <MapPin className="mr-1 h-4 w-4" aria-hidden />
                {pinMode ? "Click on map..." : "Pin to map"}
              </Button>
            </div>

            <QuizMap
              objects={mapObjects}
              onMapClick={handleMapClick}
              height="400px"
              pinMode={pinMode}
            />
          </CardContent>
        </Card>

        {/* List of existing objects with per-object radius */}
        {rows.length > 0 && (
          <Card className="border-border/80 bg-card/80 shadow-sm backdrop-blur">
            <CardHeader className="flex flex-row items-start justify-between gap-4">
              <div>
                <CardTitle>Object list ({rows.length})</CardTitle>
                <CardDescription>
                  Adjust error radius for each object.
                </CardDescription>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addRow}
              >
                <Plus className="mr-1 h-4 w-4" aria-hidden />
                Add row
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {rows.map((row, index) => (
                <div
                  key={index}
                  className="flex flex-col gap-3 rounded-xl border border-border/70 bg-background/60 p-4 sm:flex-row sm:items-center"
                >
                  <div className="flex-1 space-y-1">
                    <Label htmlFor={`name-${index}`}>Name</Label>
                    <Input
                      id={`name-${index}`}
                      value={row.name}
                      onChange={(e) =>
                        setRows((r) =>
                          r.map((x, i) =>
                            i === index ? { ...x, name: e.target.value } : x,
                          ),
                        )
                      }
                    />
                  </div>
                  {row.latitude !== null && (
                    <p className="text-xs text-muted-foreground sm:whitespace-nowrap">
                      {row.latitude.toFixed(4)}, {row.longitude!.toFixed(4)}
                    </p>
                  )}
                  <div className="flex items-center gap-2">
                    <Label
                      htmlFor={`radius-${index}`}
                      className="text-xs text-muted-foreground"
                    >
                      Radius (km):
                    </Label>
                    <Input
                      id={`radius-${index}`}
                      type="number"
                      min={1}
                      value={row.error_radius_km}
                      onChange={(e) =>
                        setRows((r) =>
                          r.map((x, i) =>
                            i === index
                              ? {
                                  ...x,
                                  error_radius_km: Number(e.target.value),
                                }
                              : x,
                          ),
                        )
                      }
                      className="w-24"
                    />
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={rows.length === 1}
                    onClick={() => removeRow(index)}
                    aria-label="Remove row"
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {error ? <p className="text-sm text-destructive">{error}</p> : null}

        <div className="flex flex-wrap justify-end gap-3">
          <Button
            variant="outline"
            type="button"
            nativeButton={false}
            render={<Link href="/teacher/dashboard" />}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={loading}>
            {loading ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </form>
    </div>
  );
}
