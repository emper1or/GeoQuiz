"use client";

import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { clearSession } from "@/lib/auth";

export function LogoutButton() {
  const router = useRouter();

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => {
        clearSession();
        router.push("/auth/login");
        router.refresh();
      }}
    >
      Log out
    </Button>
  );
}
