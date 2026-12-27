"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { GuestTicketApp } from "@/components/GuestTicketApp";

function TicketsInner() {
  const params = useSearchParams();
  return <GuestTicketApp invite={params.get("invite") ?? ""} />;
}

export default function TicketsPage() {
  return (
    <Suspense fallback={<p>Opening ticket request…</p>}>
      <TicketsInner />
    </Suspense>
  );
}
