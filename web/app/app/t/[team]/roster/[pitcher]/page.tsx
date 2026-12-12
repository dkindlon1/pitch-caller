import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { pitchersOf, teamFor, ROLE } from "@/lib/team";
import { gradeHistory } from "@/lib/player";
import { PitcherHead } from "../../../../_uploads/pitcher-head";
import { KINDS, PITCH_TYPES, signOf } from "@/lib/docs";
import { v11Pitch } from "@/lib/engine_server";
import { revertGrade, savePitcher, setMinor18 } from "../../actions";
import { getServerSupabase } from "@/lib/supabase/server";
import { gameEvents, teamGames, type SB } from "@/lib/report_fetch.ts";
import { peakLabel } from "@/lib/outcome";
import { box14, cleanGrade10, confirmed14, idOk, shown14, suggest14, v14Level } from "@/lib/grades14";
import { Notice, type Search } from "../../ui";

export const metadata: Metadata = { title: "Pitcher · PitchIQ", robots: { index: false } };
type Params = Promise<{ team: string; pitcher: string }>;

export default function PitcherPage({ params, searchParams }: { params: Params; searchParams: Search }) {
  return <Suspense fallback={<p className="shell-note">Loading…</p>}><Body params={params} searchParams={searchParams} /></Suspense>;
}

async function Body({ params, searchParams }: { params: Params; searchParams: Search }) {
  const { team, pitcher } = await params, sp = await searchParams;
  const { manage, can, isCoach, team: row } = await teamFor(team);
  if (!isCoach) notFound();
  const p = (await pitchersOf(team)).find((x) => x.id === pitcher && !x.deletedAt);
  if (!p) notFound();
  const roster = manage("manage_roster"), grades = can("edit_grades") || roster;
  const hist = await gradeHistory(team, p.id);
  const byPlayer = hist.filter((h) => h.by_role === "player" && !h.reverted_at);
  const FIELD = { grade: "stuff", command: "command", strike_grade: "strike grade", confidence_grade: "confidence" } as const;
  const day = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const ro = !roster, v14 = v14Level(row.level);
  const { data: minorRows } = await (await getServerSupabase()).from("minor_guardians").select("parent_email").eq("program_id", team).eq("pitcher_id", p.id).limit(1);
  const parentEmail = ((minorRows || [])[0] as { parent_email?: string } | undefined)?.parent_email || "";
  // his peak archetype (outcome tracking), from every game he's pitched in
  const sbd = (await getServerSupabase()) as unknown as SB, gl = await teamGames(sbd, team);
  const peak = peakLabel(await gameEvents(sbd, team, gl.map((g) => g.id), p.id), gl.map((g) => ({ id: g.id, date: String(g.date) })), p.pitches || []);
  return (
    <>
      <PitcherHead team={team} p={p} at="profile" />
      {peak ? <p className="shell-note" style={{ marginTop: -6 }}>At his best: <b style={{ color: "var(--text)" }}>{peak}</b> <span className="small">(from his charted games)</span></p> : null}
      <Notice sp={sp} />
      <form action={savePitcher} className="shell-form" aria-label="Pitcher">
        <input type="hidden" name="rows14" value="id" /><input type="hidden" name="team" value={team} /><input type="hidden" name="pitcher" value={p.id} />
        <div className="row-fields">
          <label>Name<input name="name" defaultValue={p.name} disabled={ro} maxLength={80} /></label>
          <label className="w-num">Number<input name="number" defaultValue={p.number} disabled={ro} maxLength={4} /></label>
          <label className="w-sel">Throws<select name="hand" defaultValue={p.hand} disabled={ro}><option value="R">Right</option><option value="L">Left</option></select></label>
          <label className="w-sel">Role<select name="role" defaultValue={p.role === "RP" ? "RP" : "SP"} disabled={ro}><option value="SP">Starter</option><option value="RP">Reliever</option></select></label>
        </div>
        <fieldset>
          <legend>Arsenal (stuff and command, 1 to 5; 3 is average; stuff is compared with other pitches of the same type)</legend>
          <p className="shell-note">Velo is his usual speed in mph. Leave it blank and the engine uses a typical speed for the level; the call reasons quote speeds, so enter it when you know it.</p>
          {v14 ? <p className="shell-note">Strike and confidence are 1 to 10 and feed the calls. A grey number is a suggestion from command (strike) and stuff (confidence). Tick Confirmed to take it, or type your own number. A game can&apos;t start until every pitch in use has a confirmed strike grade, and a strike grade the player changes waits for you to confirm it again.</p> : null}
          {(p.pitches || []).some((_, j) => !idOk(p.pitches || [], j)) ? <p className="shell-note">A pitch added on the iPad without an id of its own is shown locked here: change it on the iPad.</p> : null}
          <div className="tbl-scroll" tabIndex={0}><table className="data-tbl arsenal" aria-label="Arsenal">
            <thead><tr><th>Sign</th><th>Pitch</th><th>Type</th><th title="Compared with other pitches of the same type and shape: a 3 sweeper is an average sweeper">Stuff</th><th>Command</th>{v14 ? <><th>Strike</th><th>Confidence</th><th>Confirmed</th></> : null}<th>Velo</th><th>In use</th></tr></thead>
            <tbody>{(p.pitches || []).map((d, i) => { const own = idOk(p.pitches || [], i), sg = suggest14(d), k = box14(d.id), s10 = cleanGrade10(d.strike_grade), c10 = cleanGrade10(d.confidence_grade); return (
              <tr key={`${d.id}:${i}`}>
                <td><input type="hidden" name={`pid_${i}`} value={own ? d.id : ""} /><span className={`chip k-${v11Pitch(d).kind}`}>{signOf(v11Pitch(d))}</span></td>
                <td><input name={`name_${i}`} defaultValue={d.name} aria-label={`Pitch ${i + 1} name`} disabled={!grades || !own} maxLength={40} /></td>
                <td><select name={`type_${i}`} defaultValue={d.type} aria-label={`Pitch ${i + 1} type`} disabled={!grades || !own}>
                  {Object.keys(PITCH_TYPES).map((tp) => <option key={tp} value={tp}>{tp === KINDS[PITCH_TYPES[tp].kind] ? tp : `${tp} (${KINDS[PITCH_TYPES[tp].kind].toLowerCase()})`}</option>)}</select></td>
                <td><input name={`grade_${i}`} type="number" min={1} max={5} defaultValue={d.grade === "" ? "" : d.grade} placeholder="3" aria-label={`Pitch ${i + 1} stuff`} disabled={!grades || !own} /></td>
                <td><input name={`command_${i}`} type="number" min={1} max={5} defaultValue={d.command === "" ? "" : d.command} placeholder="3" aria-label={`Pitch ${i + 1} command`} disabled={!grades || !own} /></td>
                {v14 ? <>
                  <td><input type="hidden" name={k.shown} value={shown14(d)} /><input name={k.strike} type="number" min={1} max={10} step={1} inputMode="numeric" defaultValue={s10} placeholder={String(sg.strike)} aria-label={`Pitch ${i + 1} strike, 1 to 10${s10 === "" ? `, suggested ${sg.strike}` : ""}`} disabled={!grades || !own} /></td>
                  <td><input name={k.confidence} type="number" min={1} max={10} step={1} inputMode="numeric" defaultValue={c10} placeholder={String(sg.confidence)} aria-label={`Pitch ${i + 1} confidence, 1 to 10${c10 === "" ? `, suggested ${sg.confidence}` : ""}`} disabled={!grades || !own} /></td>
                  <td><input name={k.ok} type="checkbox" defaultChecked={confirmed14(d)} aria-label={`Pitch ${i + 1} strike grade confirmed`} disabled={!grades || !own} /></td>
                </> : null}
                <td><input name={`velo_${i}`} type="number" min={40} max={105} step={0.5} inputMode="decimal" defaultValue={d.velo === "" || d.velo == null ? "" : d.velo} placeholder="mph" aria-label={`Pitch ${i + 1} velocity, mph`} disabled={!grades || !own} /></td>
                <td><input name={`active_${i}`} type="checkbox" defaultChecked={d.active !== false} aria-label={`Pitch ${i + 1} in use`} disabled={!grades || !own} /></td>
              </tr>); })}</tbody>
          </table></div>
          {grades ? <label className="w-wide">Add a pitch<select name="add_type" defaultValue=""><option value="">None</option>{Object.keys(PITCH_TYPES).map((tp) => <option key={tp} value={tp}>{tp}</option>)}</select></label> : null}
        </fieldset>
        {grades ? <button type="submit" className="shell-btn primary">Save</button> : <p className="shell-note">Your role on this team can see the arsenal but not change it.</p>}
      </form>

      <section aria-labelledby="hist-h">
        <h2 id="hist-h" className="shell-h2">Grade changes {byPlayer.length ? <span className="pill-warn">{byPlayer.length} changed by player</span> : null}</h2>
        {hist.length ? (
          <ul className="plain-list hist" aria-label="Grade changes">{hist.map((h) => (
            <li key={h.id}>
              <span className="mono">{day(h.changed_at)}</span> <span>{h.pitch_name || "A pitch"} {FIELD[h.field]} {h.old_value ?? "–"} → <b>{h.new_value ?? "–"}</b>
              {" · "}{h.by_role ? (ROLE[h.by_role] || h.by_role) : "someone"}</span>
              {h.by_role === "player" && !h.reverted_at ? <span className="pill-warn">Changed by player</span> : null}
              {h.reverted_at ? <span className="lbl"> put back</span> : null}
              {grades && h.by_role === "player" && !h.reverted_at ? (
                <form action={revertGrade} className="inline" aria-label={`Put back ${h.pitch_name || "pitch"} ${FIELD[h.field]}`}>
                  <input type="hidden" name="team" value={team} /><input type="hidden" name="pitcher" value={p.id} /><input type="hidden" name="hist" value={h.id} />
                  <button type="submit" className="shell-btn text">Put back to {h.old_value ?? "blank"}</button>
                </form>) : null}
            </li>))}</ul>
        ) : <p className="shell-note">No grade changes yet. When the player changes a grade in his portal, it shows here and you can put it back.</p>}
      </section>
      <section aria-labelledby="minor-h" className="shell-form" style={{ marginTop: 28 }}>
        <h2 id="minor-h" className="shell-h2">Under 18</h2>
        <p className="shell-note small">A player under 18 can make a public link to his season recap, but it stays off until his parent&apos;s account approves it. The parent signs in with this email to approve (no team access comes with it).</p>
        {roster ? (
          <form action={setMinor18} className="shell-form" aria-label="Under 18">
            <input type="hidden" name="team" value={team} /><input type="hidden" name="pitcher" value={p.id} />
            <label className="rp-check" style={{ display: "inline-flex", gap: 8, alignItems: "center" }}><input type="checkbox" name="under18" defaultChecked={!!parentEmail} /> He&apos;s under 18</label>
            <label><span>Parent&apos;s email</span><input name="parent_email" type="email" autoComplete="off" spellCheck={false} defaultValue={parentEmail} placeholder="parent@example.com…" /></label>
            <button type="submit" className="shell-btn small">Save</button>
          </form>
        ) : <p className="shell-note small">{parentEmail ? `Marked under 18; a public link needs his parent's approval.` : "Not marked under 18."}</p>}
      </section>
    </>
  );
}
