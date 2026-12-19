"use server";
import { redirect } from "next/navigation";
import { getServerSupabase } from "@/lib/supabase/server";
import { uploadAccess } from "../_uploads/access";

// Perceived shape and arm slot (analytics A4b, Drew's seventh set): a pitch's card and "how much", and his arm slot.
// Everything goes through the database's own checks (pc_perceived_shape_set / _clear, pc_perceived_slot_set / _clear:
// his own account or a coach who reviews uploads, on an active team, never a held minor; the card must belong to the
// pitch's kind), with the signed-in person's own session. Portal only: nothing here writes the pitcher record, so nothing
// reaches the game app or the engine (ruling 6). Tables: migration 20261219000000, local only until Drew decides.
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const WIN = new Set(["outing", "last5"]), SRC = new Set(["pitchiq", "trackman"]);

function back(base: string, f: FormData, extra: Record<string, string>): never {
  const q = new URLSearchParams();
  const w = str(f, "w"), src = str(f, "src"), pitch = str(f, "pitch");
  if (WIN.has(w)) q.set("w", w);
  if (SRC.has(src)) q.set("src", src);
  if (/^[\w:-]{1,80}$/.test(pitch)) q.set("pitch", pitch);
  for (const [k, v] of Object.entries(extra)) q.set(k, v);
  redirect(`${base}/dashboard?${q.toString()}${str(f, "at") === "slot" ? "#h-words" : ""}`);
}
const why = (code: string | undefined, m: string) => (code === "42501" || /can't/i.test(m) ? "not_allowed" : /pitches/i.test(m) ? "pitch" : /kind/i.test(m) ? "kind" : /card/i.test(m) ? "card" : /slot/i.test(m) ? "slot" : "save");

export async function setShape(f: FormData) {
  const a = await uploadAccess(str(f, "team"), str(f, "pitcher"));
  if (!a.edit) back(a.base, f, { error: "shape_not_allowed" });
  const card = str(f, "card"), how = str(f, "how");
  if (!card) back(a.base, f, { error: "shape_pick" });
  const sb = await getServerSupabase();
  const { error } = await sb.rpc("pc_perceived_shape_set", { p: a.team.team_id, pitcher: a.pitcher.id, pitch: str(f, "pitch"), card_id: card, how: how || null });
  if (error) back(a.base, f, { error: `shape_${why(error.code, error.message)}` });
  back(a.base, f, { ok: "shape_saved" });
}

export async function clearShape(f: FormData) {
  const a = await uploadAccess(str(f, "team"), str(f, "pitcher"));
  if (!a.edit) back(a.base, f, { error: "shape_not_allowed" });
  const sb = await getServerSupabase();
  const { error } = await sb.rpc("pc_perceived_shape_clear", { p: a.team.team_id, pitcher: a.pitcher.id, pitch: str(f, "pitch") });
  if (error) back(a.base, f, { error: `shape_${why(error.code, error.message)}` });
  back(a.base, f, { ok: "shape_cleared" });
}

export async function setSlot(f: FormData) {
  const a = await uploadAccess(str(f, "team"), str(f, "pitcher"));
  if (!a.edit) back(a.base, f, { slot_error: "not_allowed" });
  const pick = str(f, "slot");
  if (!pick) back(a.base, f, { slot_error: "pick" });
  const sb = await getServerSupabase();
  const { error } = await sb.rpc("pc_perceived_slot_set", { p: a.team.team_id, pitcher: a.pitcher.id, pick });
  if (error) back(a.base, f, { slot_error: why(error.code, error.message) });
  back(a.base, f, { slot_ok: "saved" });
}

export async function clearSlot(f: FormData) {
  const a = await uploadAccess(str(f, "team"), str(f, "pitcher"));
  if (!a.edit) back(a.base, f, { slot_error: "not_allowed" });
  const sb = await getServerSupabase();
  const { error } = await sb.rpc("pc_perceived_slot_clear", { p: a.team.team_id, pitcher: a.pitcher.id });
  if (error) back(a.base, f, { slot_error: why(error.code, error.message) });
  back(a.base, f, { slot_ok: "cleared" });
}
