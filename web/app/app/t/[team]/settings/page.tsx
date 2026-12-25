import type { Metadata } from "next";
import { Suspense } from "react";
import { ensureOurTeam, teamFor, teamRule } from "@/lib/team";
import PCRules from "@/lib/pitch_rules";
import { markSeasonOver, removeWatch, saveSettings, setProjectedPlayers } from "../actions";
import { getServerSupabase } from "@/lib/supabase/server";
import { ConfirmSubmit } from "../../../_frame/ConfirmSubmit";
import { Notice, type Search } from "../ui";
import { inApp } from "@/lib/in_app_server";

export const metadata: Metadata = { title: "Settings · PitchIQ", robots: { index: false } };
type Params = Promise<{ team: string }>;

export default function Settings({ params, searchParams }: { params: Params; searchParams: Search }) {
  return <Suspense fallback={<p className="shell-note">Loading…</p>}><Body params={params} searchParams={searchParams} /></Suspense>;
}

async function Body({ params, searchParams }: { params: Params; searchParams: Search }) {
  const { team } = await params, sp = await searchParams;
  const { team: t, manage } = await teamFor(team);
  if (!manage("manage_roster")) return <p className="shell-note">Settings are for coaches who manage the roster.</p>;
  const ours = t.active ? await ensureOurTeam(t) : null;
  const rule = teamRule(ours);
  const zones = Intl.supportedValuesOf("timeZone");
  const groups = [...new Set(PCRules.PRESETS.map((x) => x.group))];
  // Build 4: the team's watches (paired and registered from the game app). Removing one stops every device on the team
  // from sending it a game key; it has to be paired again (passkey) and re-added by a coach who manages the roster.
  const { data: watchRows } = await (await getServerSupabase()).rpc("pc_watch_list", { p: team });
  const watches = (Array.isArray(watchRows) ? watchRows : []) as { watch_id: string; name: string; role: string; removed: boolean }[];
  return (
    <>
      <h1 className="shell-h1">Settings</h1>
      <Notice sp={sp} />
      <form action={saveSettings} className="shell-form rows" aria-label="Team settings">
        <input type="hidden" name="team" value={team} />
        <h2>Team</h2>
        <label><span>Team name</span><input name="name" defaultValue={t.team_name} required maxLength={120} /></label>
        <label><span>Time zone <small>(the team&apos;s dates and rest days)</small></span><select name="timezone" defaultValue={t.timezone}>{zones.map((z) => <option key={z} value={z}>{z.replace(/_/g, " ")}</option>)}</select></label>
        <h2>Pitch counts</h2>
        <label><span>Pitch-count rule</span><select name="preset" defaultValue={rule ? rule.id : ""}>
          <option value="">None</option>
          {groups.map((g) => <optgroup key={g} label={g}>{PCRules.PRESETS.filter((x) => x.group === g).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</optgroup>)}
        </select></label>
        <label className="w-num"><span>Daily limit <small>(blank: the rule&apos;s)</small></span><input name="max" type="number" min={10} max={200} defaultValue={rule && rule.edited ? rule.max : ""} placeholder={rule ? String(rule.max) : ""} /></label>
        {rule && rule.source ? <p className="shell-note small">From <a href={rule.source} target="_blank" rel="noopener">{rule.group}</a>, checked {rule.checked}. {rule.sourceNote || ""} The game app shows the full table, and any number can be changed there.</p> : null}
        <button type="submit" className="shell-btn primary">Save</button>
      </form>
      {t.active ? null : <p className="shell-note">This team isn&apos;t switched on yet: the name and time zone save now, the pitch-count rule once {(await inApp()) ? "the team is on" : "billing is done"}.</p>}
      {t.level === "hs" || t.level === "travel" ? <ProjectedSwitch team={team} /> : null}
      <Seasons team={team} active={t.active} />
      <section className="shell-form rows watches" aria-labelledby="h-watches">
        <h2 id="h-watches">Watches</h2>
        <p className="shell-note small">Watches connected from the game app (Setup, Watches). They’re prototypes for practice. The game app says when a watch isn’t paired: that link is open, so anyone nearby can read the calls or send a false one. Remove a lost or stolen watch here: no device on the team will send to it again.</p>
        {watches.length ? (
          <ul className="watch-list">
            {watches.map((w) => (
              <li key={w.watch_id} className={w.removed ? "removed" : undefined}>
                <span><b>{w.name}</b> <span className="shell-note small">{w.role === "catcher" ? "Catcher's watch" : "Pitcher's watch"}{w.removed ? " · removed" : ""}</span></span>
                {w.removed ? <span className="shell-note small">Pair it again in the game app to add it back.</span> : (
                  <details className="watch-remove">
                    <summary className="shell-btn">Remove…</summary>
                    <form action={removeWatch}>
                      <input type="hidden" name="team" value={team} /><input type="hidden" name="watch" value={w.watch_id} />
                      <p className="shell-note small">{w.name} won&apos;t be sent to again. A game it&apos;s in now keeps working until it ends or the watch restarts.</p>
                      <button type="submit" className="shell-btn danger">Remove {w.name}</button>
                    </form>
                  </details>
                )}
              </li>
            ))}
          </ul>
        ) : <p className="shell-note">No watches yet. The watch is a prototype, coming soon.</p>}
      </section>
    </>
  );
}

// Projected (A3e): who sees the estimates. HS and travel teams only (other levels have no Projected, so no switch).
async function ProjectedSwitch({ team }: { team: string }) {
  const { data } = await (await getServerSupabase()).from("programs").select("projected_players").eq("id", team).limit(1);
  const on = (data as { projected_players?: boolean }[] | null)?.[0]?.projected_players === true;
  return (
    <form action={setProjectedPlayers} className="shell-form rows proj-switch" aria-labelledby="h-projected" style={{ marginTop: 28 }}>
      <input type="hidden" name="team" value={team} />
      <h2 id="h-projected">Projected</h2>
      <p className="shell-note small">Each pitcher&apos;s dashboard can show Projected: estimates of what one better thing on one pitch could change (command, missing bats, 2 mph on the fastball), as a range. They&apos;re estimates, not promises.</p>
      <fieldset className="pq-fieldset">
        <legend>Who sees it</legend>
        <label className="check"><input type="radio" name="players_see" value="off" defaultChecked={!on} /> <span><b>Coaches only</b> <small>Every coach on the team sees each pitcher&apos;s Projected. Players and parents see nothing of it, not even an empty box.</small></span></label>
        <label className="check"><input type="radio" name="players_see" value="on" defaultChecked={on} /> <span><b>Coaches, and each player sees his own</b> <small>A player, or a parent signed in as him, sees only his own card, never a teammate&apos;s.</small></span></label>
      </fieldset>
      <p className="shell-note small">Coaches here means everyone on this team&apos;s staff: head coach, pitching coach, pitch callers and viewers.</p>
      <p className="shell-note small">Never on a public recap link, a PDF or an email. Another team&apos;s coaches never see it.</p>
      <button type="submit" className="shell-btn primary">Save who sees Projected</button>
    </form>
  );
}

// Seasons (Build 1): "Mark season over" freezes each pitcher's final recap and emails it; the season so far starts again.
async function Seasons({ team, active }: { team: string; active: boolean }) {
  const sb = await getServerSupabase();
  const { data } = await sb.from("seasons").select("id, name, start_date, end_date").eq("program_id", team).order("end_date", { ascending: false }).limit(20);
  const rows = (data || []) as { id: string; name: string; start_date: string; end_date: string }[];
  const d = (iso: string) => new Date(iso + "T12:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
  return (
    <section className="shell-form rows" aria-labelledby="seasons-h" style={{ marginTop: 28 }}>
      <h2 id="seasons-h">Seasons</h2>
      {rows.length ? <ul className="pq-list">{rows.map((r) => <li key={r.id}>{r.name} <span className="shell-note small">({d(r.start_date)} – {d(r.end_date)})</span></li>)}</ul>
        : <p className="shell-note small">No season marked over yet: every pitcher&apos;s recap is his whole history so far.</p>}
      {active ? (
        <form action={markSeasonOver} className="shell-form" aria-label="Mark season over">
          <input type="hidden" name="team" value={team} />
          <label><span>Season name</span><input name="season" required maxLength={80} placeholder="Spring 2026…" autoComplete="off" /></label>
          <p className="shell-note small">Marking the season over builds each pitcher&apos;s final recap from every game since {rows.length ? "the last season" : "the first game"} through today, freezes it, and emails it to him and to the coaches. Games after today start the next season so far. It can&apos;t be undone.</p>
          <div><ConfirmSubmit label="Mark season over" confirm="Yes, mark it over and send the recaps" keep="Not yet" /></div>
        </form>
      ) : null}
    </section>
  );
}
