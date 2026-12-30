import { Suspense } from "react";
import { connection } from "next/server";
import { getSupabase } from "@/lib/supabase";
import Dashboard from "./dashboard";

// Runs on the server, so your secret key never reaches the browser.
async function LoadSessions() {
  await connection();
  const now = Date.now();
  const since = new Date(now - 90 * 24 * 60 * 60 * 1000).toISOString();

  const { data, error } = await getSupabase()
    .from("focus_sessions")
    .select("id, created_at, focus_second")
    .gte("created_at", since)
    .order("created_at", { ascending: false });

  if (error) {
    return <p className="p-8">Could not load your sessions: {error.message}</p>;
  }

  // The newest phone event tells us if the phone is in the slot right now.
  // If this table does not exist yet, the page still works without it.
  const latest = await getSupabase()
    .from("phone_events")
    .select("created_at, phone_here")
    .order("created_at", { ascending: false })
    .limit(1);

  return <Dashboard sessions={data} live={latest.data?.[0] ?? null} now={now} />;
}

export default function Home() {
  return (
    <Suspense fallback={<p className="p-8">Loading your focus time...</p>}>
      <LoadSessions />
    </Suspense>
  );
}
