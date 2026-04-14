import type { ReactNode } from "react";

import { TeacherChrome } from "@/components/layouts/teacher-chrome";

export default function TeacherLayout({ children }: { children: ReactNode }) {
  return <TeacherChrome>{children}</TeacherChrome>;
}
