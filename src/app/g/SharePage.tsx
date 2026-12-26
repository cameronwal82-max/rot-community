"use client";

import { useSearchParams } from "next/navigation";
import { CommunityApp } from "@/components/CommunityApp";

export function SharePage() {
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  return <CommunityApp shareToken={token || undefined} />;
}
