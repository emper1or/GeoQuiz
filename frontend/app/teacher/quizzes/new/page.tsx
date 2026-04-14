"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import type { QuizDetail } from "@/types/api";

type Row = {
  name: string;
  latitude: string;
  longitude: string;
  order_index: number;
};

export default function NewQuizPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [className, setClassName] = useState("");
  const [description, setDescription] = useState("");
  const [errorRadius, setErrorRadius] = useState("50");
  const [timeLimit, setTimeLimit] = useState("60");
  const [status, setStatus] = useState("draft");
  const [rows, setRows] = useState<Row[]>([
    { name: "", latitude: "", longitude: "", order_index: 0 },
  ]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function addRow() {
    setRows((r) => [
      ...r,
      { name: "", latitude: "", longitude: "", order_index: r.length },
    ]);
  }

  function removeRow(index: number) {
    setRows((r) => r.filter((_, i) => i !== index).map((row, i) => ({ ...row, order_index: i })));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const objects = rows
        .filter((row) => row.name.trim())
        .map((row, i) => ({
          name: row.name.trim(),
          latitude: Number(row.latitude),
          longitude: Number(row.longitude),
          order_index: i,
        }));
      for (const o of objects) {
        if (Number.isNaN(o.latitude) || Number.isNaN(o.longitude)) {
          setError("Each object needs valid latitude and longitude numbers.");
          setLoading(false);
          return;
        }
      }
      const { data } = await api.post<QuizDetail>("/quizzes", {
        title: title.trim(),
        class_name: className.trim(),
        description: description.trim() || null,
        error_radius_km: Number(errorRadius) || 50,
        time_limit_sec: Number(timeLimit) || 60,
        status,
        objects,
      });
      router.push(`/teacher/quizzes/${data.id}/edit`);
      router.refresh();
    } catch (err: unknown) {
      const raw = (err as { response?: { data?: { detail?: string | string[] } } })?.response
        ?.data?.detail;
      const msg = Array.isArray(raw) ? raw.join(", ") : raw;
      setError(typeof msg === "string" ? msg : "Could not create quiz.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <div className="mb-8 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">New quiz</h1>
          <p className="mt-2 text-muted-foreground">
            Add a title, class, and geographic objects students will locate on the map.
          </p>
        </div>
        <Button variant="outline" nativeButton={false} render={<Link href="/teacher/dashboard" />}>
          Cancel
        </Button>
      </div>

      <form className="space-y-8" onSubmit={onSubmit}>
        <Card className="border-border/80 bg-card/80 shadow-sm backdrop-blur">
          <CardHeader>
            <CardTitle>Basics</CardTitle>
            <CardDescription>Shown to you when managing sessions.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="European capitals warmup"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="className">Class name</Label>
              <Input
                id="className"
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                placeholder="9B"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description (optional)</Label>
              <textarea
                id="description"
                className="min-h-[96px] w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm shadow-sm outline-none ring-offset-background placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short note for yourself…"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="radius">Error radius (km)</Label>
                <Input
                  id="radius"
                  type="number"
                  min={0}
                  step={1}
                  value={errorRadius}
                  onChange={(e) => setErrorRadius(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="limit">Time limit (sec)</Label>
                <Input
                  id="limit"
                  type="number"
                  min={1}
                  step={1}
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

        <Card className="border-border/80 bg-card/80 shadow-sm backdrop-blur">
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <div>
              <CardTitle>Geographic objects</CardTitle>
              <CardDescription>Latitude and longitude in decimal degrees (WGS‑84).</CardDescription>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={addRow}>
              <Plus className="mr-1 h-4 w-4" aria-hidden />
              Add row
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {rows.map((row, index) => (
              <div
                key={index}
                className="grid gap-3 rounded-xl border border-border/70 bg-background/60 p-4 sm:grid-cols-[1.4fr_1fr_1fr_auto]"
              >
                <div className="space-y-2">
                  <Label htmlFor={`name-${index}`}>Name</Label>
                  <Input
                    id={`name-${index}`}
                    value={row.name}
                    onChange={(e) =>
                      setRows((r) =>
                        r.map((x, i) => (i === index ? { ...x, name: e.target.value } : x))
                      )
                    }
                    placeholder="Paris"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`lat-${index}`}>Latitude</Label>
                  <Input
                    id={`lat-${index}`}
                    inputMode="decimal"
                    value={row.latitude}
                    onChange={(e) =>
                      setRows((r) =>
                        r.map((x, i) => (i === index ? { ...x, latitude: e.target.value } : x))
                      )
                    }
                    placeholder="48.8566"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`lon-${index}`}>Longitude</Label>
                  <Input
                    id={`lon-${index}`}
                    inputMode="decimal"
                    value={row.longitude}
                    onChange={(e) =>
                      setRows((r) =>
                        r.map((x, i) => (i === index ? { ...x, longitude: e.target.value } : x))
                      )
                    }
                    placeholder="2.3522"
                  />
                </div>
                <div className="flex items-end justify-end">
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
              </div>
            ))}
          </CardContent>
        </Card>

        {error ? <p className="text-sm text-destructive">{error}</p> : null}

        <div className="flex flex-wrap justify-end gap-3">
          <Button variant="outline" type="button" nativeButton={false} render={<Link href="/teacher/dashboard" />}>
            Back to dashboard
          </Button>
          <Button type="submit" disabled={loading}>
            {loading ? "Saving…" : "Create quiz"}
          </Button>
        </div>
      </form>
    </div>
  );
}
