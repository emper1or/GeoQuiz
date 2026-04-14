"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Plus, Copy, Download, Key, Pencil, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";

type ClassroomDetail = {
  id: string;
  teacher_id: string;
  name: string;
  description: string | null;
  created_at: string;
};

type StudentAccountOut = {
  id: string;
  classroom_id: string;
  login: string;
  first_name: string;
  last_name: string;
  middle_name: string | null;
  is_active: boolean;
  created_at: string;
};

type StudentWithPassword = StudentAccountOut & { password: string };
type StudentEditForm = {
  id: string;
  first_name: string;
  last_name: string;
  middle_name: string;
  is_active: boolean;
};

export default function ClassroomManagePage() {
  const params = useParams();
  const classroomId = params.id as string;

  const [classroom, setClassroom] = useState<ClassroomDetail | null>(null);
  const [students, setStudents] = useState<StudentAccountOut[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Add students modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newStudents, setNewStudents] = useState<
    { first_name: string; last_name: string; middle_name: string }[]
  >([{ first_name: "", last_name: "", middle_name: "" }]);
  const [createdCredentials, setCreatedCredentials] = useState<
    StudentWithPassword[]
  >([]);
  const [creating, setCreating] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentEditForm | null>(
    null,
  );
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [classRes, studentsRes] = await Promise.all([
        api.get<ClassroomDetail>(`/classrooms/${classroomId}`),
        api.get<StudentAccountOut[]>(`/classrooms/${classroomId}/students`),
      ]);
      setClassroom(classRes.data);
      setStudents(studentsRes.data);
    } catch {
      setError("Could not load classroom data.");
    } finally {
      setLoading(false);
    }
  }, [classroomId]);

  useEffect(() => {
    void load();
  }, [load]);

  function addStudentRow() {
    setNewStudents([
      ...newStudents,
      { first_name: "", last_name: "", middle_name: "" },
    ]);
  }

  function removeStudentRow(index: number) {
    if (newStudents.length <= 1) return;
    setNewStudents(newStudents.filter((_, i) => i !== index));
  }

  function updateStudentRow(index: number, field: string, value: string) {
    const updated = [...newStudents];
    updated[index] = { ...updated[index], [field]: value };
    setNewStudents(updated);
  }

  async function handleCreateStudents() {
    const valid = newStudents.filter(
      (s) => s.first_name.trim() && s.last_name.trim(),
    );
    if (valid.length === 0) {
      setError("Please fill in at least one student's name");
      return;
    }

    setCreating(true);
    setError(null);
    try {
      const { data } = await api.post<StudentWithPassword[]>(
        `/classrooms/${classroomId}/students/bulk`,
        valid,
      );
      setCreatedCredentials(data);
      await load();
      setShowAddModal(false);
      setNewStudents([{ first_name: "", last_name: "", middle_name: "" }]);
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } })
        ?.response?.data?.detail;
      setError(detail || "Failed to create student accounts");
    } finally {
      setCreating(false);
    }
  }

  async function regeneratePassword(studentId: string) {
    try {
      const { data } = await api.post<StudentWithPassword>(
        `/classrooms/${classroomId}/students/regenerate/${studentId}`,
      );
      setCreatedCredentials([data]);
      await load();
    } catch {
      setError("Failed to regenerate password");
    }
  }

  async function saveStudentChanges() {
    if (!editingStudent) return;
    if (!editingStudent.first_name.trim() || !editingStudent.last_name.trim()) {
      setError("First name and last name are required");
      return;
    }

    setSavingEdit(true);
    setError(null);
    try {
      await api.put(
        `/classrooms/${classroomId}/students/${editingStudent.id}`,
        {
          first_name: editingStudent.first_name.trim(),
          last_name: editingStudent.last_name.trim(),
          middle_name: editingStudent.middle_name.trim() || null,
          is_active: editingStudent.is_active,
        },
      );
      setEditingStudent(null);
      await load();
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } })
        ?.response?.data?.detail;
      setError(detail || "Failed to update student");
    } finally {
      setSavingEdit(false);
    }
  }

  async function deleteStudent(studentId: string) {
    if (!confirm("Delete this student account?")) return;

    setDeletingId(studentId);
    setError(null);
    try {
      await api.delete(`/classrooms/${classroomId}/students/${studentId}`);
      await load();
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } })
        ?.response?.data?.detail;
      setError(detail || "Failed to delete student");
    } finally {
      setDeletingId(null);
    }
  }

  function copyCredentials() {
    const text = createdCredentials
      .map(
        (s) =>
          `${s.last_name} ${s.first_name} | Login: ${s.login} | Password: ${s.password}`,
      )
      .join("\n");
    navigator.clipboard.writeText(text);
  }

  function downloadCredentials() {
    const text =
      `Classroom: ${classroom?.name}\nGenerated: ${new Date().toLocaleString()}\n\n` +
      `Last Name, First Name | Login | Password\n` +
      createdCredentials
        .map(
          (s) =>
            `${s.last_name} ${s.first_name} ${s.middle_name || ""} | ${s.login} | ${s.password}`,
        )
        .join("\n");

    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${classroom?.name || "classroom"}_credentials.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent" />
      </div>
    );
  }

  if (!classroom) {
    return (
      <div className="mx-auto max-w-5xl px-6 py-10 text-center">
        <h1 className="text-2xl font-semibold">Classroom not found</h1>
        <Button
          className="mt-4"
          nativeButton={false}
          render={<Link href="/teacher/classrooms" />}
        >
          Back to classrooms
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <div className="mb-6">
        <Link
          href="/teacher/classrooms"
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          ← Back to classrooms
        </Link>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">
            {classroom.name}
          </h1>
          {classroom.description && (
            <p className="mt-2 text-muted-foreground">
              {classroom.description}
            </p>
          )}
        </div>
        <Button onClick={() => setShowAddModal(true)}>
          <Plus className="mr-2 h-4 w-4" aria-hidden />
          Add Students
        </Button>
      </div>

      {error && (
        <div className="mt-6 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </div>
      )}

      {/* Students list */}
      <div className="mt-8 overflow-hidden rounded-2xl border border-border/80 bg-card/80 shadow-sm backdrop-blur">
        {students.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-muted-foreground">No students yet.</p>
            <Button className="mt-4" onClick={() => setShowAddModal(true)}>
              Add your first students
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-border/80 bg-muted/40">
                <tr>
                  <th className="px-4 py-3 font-medium">Full Name</th>
                  <th className="px-4 py-3 font-medium">Login</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <tr
                    key={s.id}
                    className="border-b border-border/60 last:border-0"
                  >
                    <td className="px-4 py-3 font-medium">
                      {s.last_name} {s.first_name} {s.middle_name}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">{s.login}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                          s.is_active
                            ? "bg-green-100 text-green-700"
                            : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {s.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        type="button"
                        onClick={() =>
                          setEditingStudent({
                            id: s.id,
                            first_name: s.first_name,
                            last_name: s.last_name,
                            middle_name: s.middle_name || "",
                            is_active: s.is_active,
                          })
                        }
                        aria-label="Edit student"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        type="button"
                        onClick={() => void regeneratePassword(s.id)}
                        aria-label="Regenerate password"
                      >
                        <Key className="h-3.5 w-3.5" aria-hidden />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        type="button"
                        onClick={() => void deleteStudent(s.id)}
                        disabled={deletingId === s.id}
                        aria-label="Delete student"
                      >
                        <Trash2
                          className="h-3.5 w-3.5 text-destructive"
                          aria-hidden
                        />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add students modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="mx-4 max-h-[90vh] w-full max-w-2xl overflow-auto rounded-2xl border border-border bg-card p-6 shadow-lg">
            <h2 className="text-xl font-semibold mb-4">Add Students</h2>
            <p className="text-sm text-muted-foreground mb-4">
              Enter full names. Login and password will be generated
              automatically.
            </p>

            <div className="space-y-3 mb-6">
              {newStudents.map((student, index) => (
                <div key={index} className="flex gap-2 items-center">
                  <input
                    type="text"
                    placeholder="Last Name"
                    value={student.last_name}
                    onChange={(e) =>
                      updateStudentRow(index, "last_name", e.target.value)
                    }
                    className="flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                  <input
                    type="text"
                    placeholder="First Name"
                    value={student.first_name}
                    onChange={(e) =>
                      updateStudentRow(index, "first_name", e.target.value)
                    }
                    className="flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                  <input
                    type="text"
                    placeholder="Middle Name"
                    value={student.middle_name}
                    onChange={(e) =>
                      updateStudentRow(index, "middle_name", e.target.value)
                    }
                    className="flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                  <button
                    type="button"
                    onClick={() => removeStudentRow(index)}
                    className="text-muted-foreground hover:text-destructive"
                    disabled={newStudents.length <= 1}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>

            <div className="flex gap-3 justify-end">
              <Button variant="outline" onClick={addStudentRow}>
                <Plus className="mr-1 h-4 w-4" aria-hidden />
                Add Row
              </Button>
              <Button variant="outline" onClick={() => setShowAddModal(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreateStudents} disabled={creating}>
                {creating ? "Creating..." : "Create Accounts"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {editingStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="mx-4 w-full max-w-xl rounded-2xl border border-border bg-card p-6 shadow-lg">
            <h2 className="text-xl font-semibold mb-4">Edit Student</h2>

            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  placeholder="Last Name"
                  value={editingStudent.last_name}
                  onChange={(e) =>
                    setEditingStudent({
                      ...editingStudent,
                      last_name: e.target.value,
                    })
                  }
                  className="rounded-md border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
                <input
                  type="text"
                  placeholder="First Name"
                  value={editingStudent.first_name}
                  onChange={(e) =>
                    setEditingStudent({
                      ...editingStudent,
                      first_name: e.target.value,
                    })
                  }
                  className="rounded-md border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
              <input
                type="text"
                placeholder="Middle Name"
                value={editingStudent.middle_name}
                onChange={(e) =>
                  setEditingStudent({
                    ...editingStudent,
                    middle_name: e.target.value,
                  })
                }
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={editingStudent.is_active}
                  onChange={(e) =>
                    setEditingStudent({
                      ...editingStudent,
                      is_active: e.target.checked,
                    })
                  }
                />
                Active account
              </label>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => setEditingStudent(null)}
              >
                Cancel
              </Button>
              <Button onClick={saveStudentChanges} disabled={savingEdit}>
                {savingEdit ? "Saving..." : "Save changes"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Show created credentials */}
      {createdCredentials.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="mx-4 max-h-[90vh] w-full max-w-3xl overflow-auto rounded-2xl border border-border bg-card p-6 shadow-lg">
            <h2 className="text-xl font-semibold mb-4">
              Generated Credentials
            </h2>
            <p className="text-sm text-muted-foreground mb-4">
              Save these credentials! You won&apos;t see passwords again.
            </p>

            <div className="mb-4 flex gap-2">
              <Button variant="outline" size="sm" onClick={copyCredentials}>
                <Copy className="mr-1 h-4 w-4" aria-hidden />
                Copy
              </Button>
              <Button variant="outline" size="sm" onClick={downloadCredentials}>
                <Download className="mr-1 h-4 w-4" aria-hidden />
                Download
              </Button>
            </div>

            <div className="rounded-lg border border-border bg-muted/50 p-4 font-mono text-xs space-y-1">
              {createdCredentials.map((s) => (
                <div key={s.id} className="flex justify-between gap-4">
                  <span>
                    {s.last_name} {s.first_name}
                  </span>
                  <span>
                    Login: <strong>{s.login}</strong>
                  </span>
                  <span>
                    Password: <strong>{s.password}</strong>
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-6 flex justify-end">
              <Button onClick={() => setCreatedCredentials([])}>
                I&apos;ve saved them
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
