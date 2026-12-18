"use server";
import { teamToday } from "@/lib/team";
import { redirect } from "next/navigation";
import { getServerSupabase } from "@/lib/supabase/server";
import { uploadAccess } from "../_uploads/access";

// Pitch versions (analytics A2): marking a new version of a pitch from a date, and taking a mark back. The manual mark
// is the main path; "suggested" only records that the person confirmed the automatic check's suggestion (the check
// itself never creates a version). Everything goes through the database's own checks (pc_pitch_version_mark /
// _unmark: the team's coaches who may review uploads and the pitcher's own accounts, only his own pitches), with
// the signed-in person's own session. Table pitch_versions: migration 20261217000000, local only until Drew decides.
// A3a (Drew's ruling 9): "Not a change" records that a suggestion was looked at and was not a change
// (pc_pitch_version_dismiss); taking that back is an unmark like any other.
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const WIN = new Set(["outing", "last5"]), SRC = new Set(["pitchiq", "trackman"]);

function back(base: string, f: FormData, extra: Record<string, string>): never {
  const q = new URLSearchParams();
  const w = str(f, "w"), src = str(f, "src"), pitch = str(f, "pitch");
  if (WIN.has(w)) q.set("w", w);
  if (SRC.has(src)) q.set("src", src);
  if (/^[\w:-]{1,80}$/.test(pitch)) q.set("pitch", pitch);
  for (const [k, v] of Object.entries(extra)) q.set(k, v);
  redirect(`${base}/dashboard?${q.toString()}`);
}
const why = (m: string) => (/date/i.test(m) ? "date" : /note|200/i.test(m) ? "note" : /duplicate|unique|already/i.test(m) ? "dup" : /pitches/i.test(m) ? "pitch" : /can't|not allowed|permission/i.test(m) ? "not_allowed" : "mark");

export async function markVersion(f: FormData) {
  const a = await uploadAccess(str(f, "team"), str(f, "pitcher"));
  if (!a.edit) back(a.base, f, { error: "not_allowed" });
  const starts = str(f, "starts"), note = str(f, "note"), src = str(f, "source") === "suggested" ? "suggested" : "manual";
  // up to today on the team's own calendar (the database allows a day more, for time zones)
  const today = teamToday(a.team.timezone || "America/New_York");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(starts) || starts > today || starts < "2000-01-01") back(a.base, f, { error: "date" });
  if (note.length > 200) back(a.base, f, { error: "note" });
  const sb = await getServerSupabase();
  const { error } = await sb.rpc("pc_pitch_version_mark", { p: a.team.team_id, pitcher: a.pitcher.id, pitch: str(f, "pitch"), starts, note: note || null, src });
  if (error) back(a.base, f, { error: error.code === "23505" ? "dup" : why(error.message) });
  back(a.base, f, { ok: "marked" });
}

export async function unmarkVersion(f: FormData) {
  const a = await uploadAccess(str(f, "team"), str(f, "pitcher"));
  if (!a.edit) back(a.base, f, { error: "not_allowed" });
  const mark = Number(str(f, "mark"));
  if (!Number.isSafeInteger(mark) || mark <= 0) back(a.base, f, { error: "mark" });
  const sb = await getServerSupabase();
  const { error } = await sb.rpc("pc_pitch_version_unmark", { mark });
  if (error) back(a.base, f, { error: why(error.message) });
  back(a.base, f, { ok: str(f, "undo") === "1" ? "undone" : "removed" });
}

export async function dismissSuggestion(f: FormData) {
  const a = await uploadAccess(str(f, "team"), str(f, "pitcher"));
  if (!a.edit) back(a.base, f, { error: "not_allowed" });
  const day = str(f, "day");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day < "2000-01-01" || day > teamToday(a.team.timezone || "America/New_York")) back(a.base, f, { error: "date" });
  const sb = await getServerSupabase();
  const { error } = await sb.rpc("pc_pitch_version_dismiss", { p: a.team.team_id, pitcher: a.pitcher.id, pitch: str(f, "pitch"), day });
  if (error) back(a.base, f, { error: error.code === "23505" ? "dup_day" : why(error.message) });
  back(a.base, f, { ok: "dismissed" });
}
