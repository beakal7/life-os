"use client";

import { SimpleDashboard } from "@/components/SimpleDashboard";
import { AuthGate } from "@/components/auth/AuthGate";

// Static-exported page: auth is enforced client-side; data is protected by RLS.
export default function Home() {
  return <AuthGate>{(session) => <SimpleDashboard key={session.user.id} session={session} />}</AuthGate>;
}
