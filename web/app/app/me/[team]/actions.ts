"use server";
import { redirect } from "next/navigation";
import { v11Pitch } from "@/lib/engine_server";
import { push } from "@/lib/team";
import { myPitchers, playerTeam } from "@/lib/player";
import { PITCH_TYPES, SLOTS, newPitch, type Pitch } from "@/lib/docs";
import { formBoxes, idOk, rowOf, v14Level } from "@/lib/grades14";

// A player's own changes: his profile and his arsenal. They go through pc_push like the iPad's, which keeps only the
// fields that are his (name, number, hand, slot, height, grad year, pitches) and logs every grade change.
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const back = (team: string, pitcher: string, path: string, q: string): never => redirect(`/app/me/${team}/${pitcher}${path}?${q}`);

async function mine(f: FormData) {
  const team = str(f, "team"), pitcher = str(f, "pitcher");
  const { team: row } = await playerTeam(team);
  const p = (await myPitchers(team)).find((x) => x.id === pitcher);
  if (!p) redirect(`/app/me/${team}`);
  return { team, pitcher, p, level: row.level };
}
const ok = (r: { applied: number; rejected: { reason: string }[]; error?: string }) => !r.error && !r.rejected.length;

export async function saveProfile(f: FormData) {
  const { team, pitcher, p } = await mine(f);
  const h = Number(str(f, "height_ft")), gy = str(f, "gradYear");
  const next = { ...p, name: str(f, "name").slice(0, 80) || p.name, number: str(f, "number").replace(/[^0-9]/g, "").slice(0, 3),
    hand: str(f, "hand") === "L" ? "L" as const : "R" as const,
    slot: SLOTS.includes(str(f, "slot")) ? str(f, "slot") : p.slot,
    height_ft: Number.isFinite(h) && h >= 4 && h <= 7.5 ? Math.round(h * 100) / 100 : p.height_ft,
    gradYear: /^(19|20)\d\d$/.test(gy) ? gy : gy === "" ? "" : p.gradYear };
  const r = await push(team, "pitchers", [next], "pit");
  back(team, pitcher, "/profile", ok(r) ? "ok=saved" : r.rejected.some((x) => x.reason === "team_locked") ? "error=locked" : "error=push");
}

export async function saveArsenal(f: FormData) {
  const { team, pitcher, p, level } = await mine(f);
  const grade = (v: string): number | "" => (v === "" ? "" : Math.max(1, Math.min(5, Math.round(+v) || 3)));
  let stale14 = false;
  const row = rowOf(f);
  let pitches: Pitch[] = (p.pitches || []).map((d0, r) => {
    if (!idOk(p.pitches || [], r)) return d0;   // no id of its own: its row was locked; kept exactly as it is
    const i = row(d0.id, r);
    if (i === undefined) return d0;   // a pitch with no row on this form (added elsewhere since): saved as it is
    // v1.1: the type sets kind and shape only when it changes (a shape accepted from his uploads stays); otherwise the
    // pitch is read in v1.1 terms, as the app does (lib/engine_server.ts v11Pitch)
    // a type changed somewhere else after his page opened (his old form still sends the old one) stays as it is now, and
    // so does its confirmation (review 8)
    const moved = f.has(`type0_${i}`) && str(f, `type0_${i}`) !== (d0.type || "");
    if (moved) stale14 = true;
    const d = v11Pitch(d0), type = !moved && str(f, `type_${i}`) in PITCH_TYPES ? str(f, `type_${i}`) : d.type;
    const ch = type !== d.type && type in PITCH_TYPES, t = ch ? PITCH_TYPES[type] : { kind: d.kind, shape: d.shape };
    const { sign, main, ...rest } = d as Pitch & { sign?: number; main?: boolean };
    const kept = { ...(ch || sign == null ? {} : { sign }), ...(main && ["FB", "SI", "FC"].includes(t.kind) ? { main } : {}) };
    const n = { ...rest, ...kept, type, kind: t.kind, shape: t.shape, name: str(f, `name_${i}`).slice(0, 40) || d.name,
      grade: grade(str(f, `grade_${i}`)), command: grade(str(f, `command_${i}`)), active: f.get(`active_${i}`) === "on" };
    // V1.4 (round 2, HP): his strike grade and confidence, high school and travel only; a changed strike grade waits for
    // his coach to confirm it
    if (!v14Level(level)) return n;
    const b = formBoxes(f, d0, n, "player"); if (b.stale) stale14 = true;
    // a pitch he gives another type is another pitch: a confirmed strike grade waits for his coach again
    return ch && b.pitch.strike_confirmed ? { ...b.pitch, strike_confirmed: false } : b.pitch;
  });
  const add = str(f, "add_type");
  if (add && add in PITCH_TYPES && pitches.length < 8) pitches = pitches.concat(newPitch(add));
  const r = await push(team, "pitchers", [{ ...p, pitches }], "pit");
  back(team, pitcher, "/arsenal", ok(r) ? (stale14 ? "ok=saved_stale14" : "ok=saved") : r.rejected.some((x) => x.reason === "team_locked") ? "error=locked" : "error=push");
}
