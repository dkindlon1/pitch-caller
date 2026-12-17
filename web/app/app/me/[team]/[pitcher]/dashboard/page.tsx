import type { Metadata } from "next";
import { Suspense } from "react";
import { uploadAccess } from "../../../../_uploads/access";
import { Dashboard } from "../../../../_dash/dashboard";

// The pitcher's own dashboard (analytics A1): an item in his menu, replacing nothing. uploadAccess lets in only his
// own pitcher; a coach never gets here (the player layout above shows him not-found; he uses the coach tab).
export const metadata: Metadata = { title: "Dashboard · PitchIQ", robots: { index: false } };
type Params = Promise<{ team: string; pitcher: string }>;
type Search = Promise<Record<string, string | string[] | undefined>>;

export default function DashboardPage({ params, searchParams }: { params: Params; searchParams: Search }) {
  return <Suspense fallback={<p className="shell-note">Loading…</p>}><Body params={params} searchParams={searchParams} /></Suspense>;
}
async function Body({ params, searchParams }: { params: Params; searchParams: Search }) {
  const { team, pitcher } = await params;
  const a = await uploadAccess(team, pitcher);
  return <><h1 className="shell-h1">Dashboard</h1><Dashboard a={a} sp={await searchParams} /></>;
}
