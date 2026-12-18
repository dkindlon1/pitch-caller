// The pitcher dashboard's read (analytics job A1). Private: the pitcher himself (or the parent signed in as him) and
// his team's coaches. Takes any Supabase client acting as the signed-in user (the website's per-request client, or
// supabase-js in a test), so the database's own rules decide what comes back. No migration: it reads only what
// existing functions and policies already allow:
//   - a coach: the team's games (pc_game_list) and their events for this pitcher (row level security on events: the
//     team's coaches), as the outing reports read them;
//   - the pitcher: pc_my_report (his own pitches only, coach-only fields left out), as his own reports read them;
//   - both: his TrackMan pitches (row level security on upload_pitches: the team's coaches, and the account linked
//     to him, which is how a parent of an under-13 signs in).
// pc_my_report leaves out the V1.4 called spot (`aim`; its report_event builder predates V1.4). For his own pitches
// only, a server can add it back (`aimsFor`, with the server key): it asks only for the event ids the database already
// returned to him, and takes only the aim's intent and spot. The A1 screen doesn't use it (command, the one number that
// needs the called spot, isn't on the screen yet), so the page never holds the server key for this. (Decided by the loop, flagged: a migration adding `aim` to
// his own view would be cleaner, and would have to keep it out of the public recap, which shares that builder.)
//
// Nothing here is ever read by buildRecap, the report jobs, public_recap, the PDFs, the exports or the emails (a test
// in dash_fetch.test.ts checks the 36 files the A0 report lists import none of the dashboard's modules).
import { gameEvents, myReport, seasonSoFarStart, teamGames, teamSeasons, type SB } from "./report_fetch.ts";
import { fromEvents, fromUploads, type DashRow, type MoveDot, type UpPitch } from "./dash_now.ts";
import type { Ev, PitchInfo } from "./report_data.ts";
import type { Mark, UpShape } from "./dash_history.ts";

export type DashPitch = PitchInfo & { type?: string | null };
export type AimLookup = (ids: string[]) => Promise<Map<string, unknown>>;
export type DashSource = { piq: DashRow[]; tm: DashRow[]; seasonStart: string | null; games: number; aims: { asked: number; added: number } };

const PAGE = 1000;
const EV_ID = /^[\w:-]{1,80}$/;

/** His TrackMan pitches with their session's type and date (row level security decides). */
export async function uploadPitches(sb: SB, team: string, pitcher: string, names: (type: string) => string | undefined): Promise<UpPitch[]> {
  const out: UpPitch[] = [];
  for (let from = 0; from < 50000; from += PAGE) {
    const { data, error } = await sb.from("upload_pitches").select("upload_id, idx, pitch_type, kind, balls, strikes, res, contact, batter_side, excluded, plate_x_ft, plate_z_ft, velo_mph, ivb_in, hb_in, developing, uploads!inner(session_type, session_date)")
      .eq("program_id", team).eq("pitcher_id", pitcher).order("upload_id").order("idx").range(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    const rows = (data || []) as (UpPitch & { uploads: { session_type: string; session_date: string } })[];
    for (const r of rows) {
      const { uploads, ...rest } = r;
      const num = (v: unknown) => (v === null || v === undefined ? null : +v);
      out.push({ ...rest, plate_x_ft: num(rest.plate_x_ft), plate_z_ft: num(rest.plate_z_ft), velo_mph: num(rest.velo_mph),
        pitch_name: names(rest.pitch_type), session_type: uploads.session_type, session_date: uploads.session_date });
    }
    if (rows.length < PAGE) break;
  }
  return out;
}

/**
 * One pitcher's dashboard rows. `who` is how the page reached him (the portal's own check, uploadAccess): "player" reads
 * through pc_my_report, "staff" through the team's events. Someone the database doesn't let in gets no rows (a player
 * asking for another pitcher: pc_my_report returns nothing; a coach of another team: no events, no uploads).
 */
export async function dashRows(sb: SB, team: string, pitcher: { id: string; hand?: string | null; pitches?: DashPitch[] }, who: "player" | "staff",
  aimsFor?: AimLookup): Promise<DashSource> {
  const pitches = pitcher.pitches || [];
  const typeName = (type: string) => pitches.find((x) => x.type === type)?.name || undefined;
  let events: Ev[] = [], games: { id: string; date: string; time?: string | null }[] = [], seasonStart: string | null = null, asked = 0, added = 0;
  if (who === "player") {
    const rep = await myReport(sb, team, pitcher.id);
    if (rep) {
      games = rep.games.map((g) => ({ id: g.id, date: String(g.date) }));
      seasonStart = rep.season_start;
      events = rep.events;
      const ids = events.map((e) => String(e.id ?? "")).filter((id) => EV_ID.test(id));
      if (aimsFor && ids.length) {
        asked = ids.length;
        const aims = await aimsFor(ids);
        events = events.map((e) => { const a = aims.get(String(e.id ?? "")); if (a && typeof a === "object") { added++; return { ...e, aim: a } as Ev; } return e; });
      }
    }
  } else {
    const list = await teamGames(sb, team);
    // pc_game_list also returns the game plan's first-pitch time ("starts"): a doubleheader's order when no pitch of a
    // game carries its logged time (dash_now outingsOf). pc_my_report has no time, so the player's read goes without it.
    games = list.map((g) => ({ id: g.id, date: String(g.date), time: (g as { starts?: string | null }).starts ?? null }));
    events = games.length ? await gameEvents(sb, team, games.map((g) => g.id), pitcher.id) : [];
    seasonStart = seasonSoFarStart(await teamSeasons(sb, team));
  }
  const ups = await uploadPitches(sb, team, pitcher.id, typeName);
  return { piq: fromEvents(events, games, pitches, pitcher.hand), tm: fromUploads(ups), seasonStart, games: games.length, aims: { asked, added } };
}

/** The movement map's dots: every upload pitch with measured break (bullpens too), excluded pitches out, with its
 * session's date and type so the map can follow the window (dash_now moveWindow). */
export async function movementDots(sb: SB, team: string, pitcher: string): Promise<MoveDot[]> {
  const out: MoveDot[] = [];
  for (let from = 0; from < 50000; from += PAGE) {
    const { data, error } = await sb.from("upload_pitches").select("pitch_type, kind, ivb_in, hb_in, excluded, developing, uploads!inner(session_type, session_date)")
      .eq("program_id", team).eq("pitcher_id", pitcher).order("upload_id").order("idx").range(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    const rows = (data || []) as { pitch_type: string; kind: string; ivb_in: unknown; hb_in: unknown; excluded: boolean; developing: boolean; uploads: { session_type: string; session_date: string } }[];
    for (const r of rows) if (!r.excluded && r.ivb_in !== null && r.hb_in !== null) out.push({ type: r.pitch_type, kind: r.kind, ivb: +(r.ivb_in as number), hb: +(r.hb_in as number),
      developing: !!r.developing, date: r.uploads.session_date, session: r.uploads.session_type });
    if (rows.length < PAGE) break;
  }
  return out;
}

// ---------------------------------------------------------------- History (A2)
/** His upload pitches with the shape fields and their session's type and date (row level security decides). */
export async function historyUploads(sb: SB, team: string, pitcher: string): Promise<UpShape[]> {
  const out: UpShape[] = [];
  const num = (v: unknown) => (v === null || v === undefined ? null : +v);
  for (let from = 0; from < 50000; from += PAGE) {
    const { data, error } = await sb.from("upload_pitches").select("upload_id, idx, pitch_type, kind, excluded, developing, velo_mph, ivb_in, hb_in, spin_rpm, rel_height_ft, rel_side_ft, uploads!inner(session_type, session_date)")
      .eq("program_id", team).eq("pitcher_id", pitcher).order("upload_id").order("idx").range(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    const rows = (data || []) as (Omit<UpShape, "session_type" | "session_date"> & { uploads: { session_type: string; session_date: string } })[];
    for (const { uploads, ...r } of rows) out.push({ ...r, velo_mph: num(r.velo_mph), ivb_in: num(r.ivb_in), hb_in: num(r.hb_in), spin_rpm: num(r.spin_rpm),
      rel_height_ft: num(r.rel_height_ft), rel_side_ft: num(r.rel_side_ft), session_type: uploads.session_type, session_date: uploads.session_date });
    if (rows.length < PAGE) break;
  }
  return out;
}
/** His pitch-version marks (table pitch_versions, migration 20261217000000: local only until Drew decides). Row level
 * security: the team's coaches and the accounts linked to him. Where the table doesn't exist yet, no marks and
 * `ready: false`, so the screen can say marking isn't switched on. */
export async function versionMarks(sb: SB, team: string, pitcher: string): Promise<{ ready: boolean; marks: Mark[] }> {
  const { data, error } = await sb.from("pitch_versions").select("id, pitch_id, starts_on, note, source, marked_as, status, created_at")
    .eq("program_id", team).eq("pitcher_id", pitcher).order("starts_on").order("id").limit(1000);
  if (error) {
    // only "no such table" (PostgREST PGRST205, Postgres 42P01): a missing column or a permission error still throws
    const code = (error as { code?: string }).code;
    if (code === "PGRST205" || code === "42P01") return { ready: false, marks: [] };
    throw new Error(error.message);
  }
  return { ready: true, marks: ((data || []) as Mark[]).map((m) => ({ ...m, id: Number(m.id) })) };
}

/** The server-key lookup for `aim`, given the URL and key (the website passes its own; a test passes the local ones).
 * Only the event ids asked for, only on this team and pitcher, only the `aim` field. */
export function aimLookup(url: string, key: string, team: string, pitcher: string): AimLookup {
  return async (ids) => {
    const out = new Map<string, unknown>();
    const clean = [...new Set(ids.filter((id) => EV_ID.test(id)))];
    for (let i = 0; i < clean.length; i += 100) {
      const list = clean.slice(i, i + 100).map((id) => `"${id}"`).join(",");
      const q = `select=id,intent:doc->aim->>intent,spot:doc->aim->>spot&program_id=eq.${encodeURIComponent(team)}&pitcher_id=eq.${encodeURIComponent(pitcher)}&id=in.(${encodeURIComponent(list)})`;
      const res = await fetch(`${url.replace(/\/$/, "")}/rest/v1/events?${q}`, { headers: { apikey: key, authorization: `Bearer ${key}` }, cache: "no-store" });
      if (!res.ok) throw new Error(`aim lookup failed (${res.status})`);
      for (const r of (await res.json()) as { id: string; intent: string | null; spot: string | null }[]) if (r.intent) out.set(r.id, { intent: r.intent, spot: r.spot ?? null });
    }
    return out;
  };
}
