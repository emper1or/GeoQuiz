"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Plus, Users, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";

type ClassroomOut = {
  id: string;
  teacher_id: string;
  name: string;
  description: string | null;
  student_count: number;
  created_at: string;
};

export default function TeacherClassroomsPage() {
  const [classrooms, setClassrooms] = useState<ClassroomOut[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get<ClassroomOut[]>("/classrooms");
      setClassrooms(data);
    } catch {
      setError("Could not load classrooms.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function deleteClassroom(id: string) {
    if (
      !confirm("Delete this classroom? All student accounts will be removed.")
    )
      return;
    try {
      await api.delete(`/classrooms/${id}`);
      await load();
    } catch {
      setError("Failed to delete classroom.");
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Classrooms</h1>
          <p className="mt-2 text-muted-foreground">
            Manage your classes and student accounts.
          </p>
        </div>
        <Button
          nativeButton={false}
          render={<Link href="/teacher/classrooms/new" />}
        >
          <Plus className="mr-2 h-4 w-4" aria-hidden />
          New classroom
        </Button>
      </div>

      {error ? <p className="mt-6 text-sm text-destructive">{error}</p> : null}

      <div className="mt-8 overflow-hidden rounded-2xl border border-border/80 bg-card/80 shadow-sm backdrop-blur">
        {loading ? (
          <p className="p-8 text-sm text-muted-foreground">Loading...</p>
        ) : classrooms.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-muted-foreground">No classrooms yet.</p>
            <Button
              className="mt-4"
              nativeButton={false}
              render={<Link href="/teacher/classrooms/new" />}
            >
              Create your first classroom
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-border/80 bg-muted/40">
                <tr>
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Students</th>
                  <th className="px-4 py-3 font-medium">Created</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {classrooms.map((c) => (
                  <tr
                    key={c.id}
                    className="border-b border-border/60 last:border-0"
                  >
                    <td className="px-4 py-3">
                      <Link
                        href={`/teacher/classrooms/${c.id}`}
                        className="font-medium text-primary hover:underline"
                      >
                        {c.name}
                      </Link>
                      {c.description && (
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {c.description}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                        <Users className="h-4 w-4" aria-hidden />
                        {c.student_count}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {new Date(c.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          nativeButton={false}
                          render={<Link href={`/teacher/classrooms/${c.id}`} />}
                        >
                          <Users className="h-3.5 w-3.5" aria-hidden />
                          <span className="sr-only">Manage students</span>
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          type="button"
                          onClick={() => void deleteClassroom(c.id)}
                          aria-label="Delete classroom"
                        >
                          <Trash2
                            className="h-3.5 w-3.5 text-destructive"
                            aria-hidden
                          />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
