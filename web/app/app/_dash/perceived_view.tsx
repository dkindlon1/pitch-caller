import "server-only";
import Link from "next/link";
import { cardsFor, KIND_NAME, HOW_MUCH, SLOTS4, WORDS_ONLY_LABEL, type Card } from "@/lib/shape_cards";
import type { Perceived, PitchShape, SlotView } from "@/lib/perceived";
import { setShape, clearShape, setSlot, clearSlot } from "./perceived_actions";

// Perceived shape and arm slot (analytics A4, Drew's seventh set): his own words for what a pitch does, and his arm
// slot. Words only (ruling 1): no movement numbers, no bands, never a dot on the movement map. Portal only (ruling 6):
// none of it reaches the game app or the engine. Who may change it is the database's rule (his own account, or a coach
// who reviews uploads); the page shows the form only to them.
const KINDS6 = ["FB", "SI", "FC", "SL", "CB", "CH"];
const kindCls = (k: string) => `k-${KINDS6.includes(k) ? k : "FB"}`;
const byWho = (by: "player" | "coach" | null) => (by === "player" ? "set by the pitcher" : by === "coach" ? "set by a coach" : "");
export const shapeWords = (card: Card, how: string | null) => `${card.word}${how ? `, ${how}` : ""}`;

export type WordsCtx = { team: string; pitcher: string; edit: boolean; w: string; src: string };
const Hidden = ({ c, pitch }: { c: WordsCtx; pitch?: string }) => (<>
  <input type="hidden" name="team" value={c.team} /><input type="hidden" name="pitcher" value={c.pitcher} />
  {pitch ? <input type="hidden" name="pitch" value={pitch} /> : null}
  <input type="hidden" name="w" value={c.w} /><input type="hidden" name="src" value={c.src} />
</>);

const SHAPE_MSG: Record<string, string> = {
  shape_saved: "Saved. It shows as what he said, in words only.", shape_cleared: "Cleared.",
  shape_not_allowed: "Only his own account and his coaches who review uploads can set his shapes.", shape_pick: "Pick a card first.",
  shape_pitch: "That isn’t one of his pitches.", shape_kind: "That card isn’t one for this kind of pitch.", shape_card: "That isn’t one of the cards. Pick one from the list.",
  shape_slot: "That didn’t work. Try again, or reload the page.", shape_save: "That didn’t work. Try again, or reload the page.",
};
/** the sheet's status line for a shape save, if this visit came back from one */
export const shapeMsg = (sp: { ok?: string; error?: string }) => (sp.ok && SHAPE_MSG[sp.ok]) || (sp.error && sp.error.startsWith("shape_") ? SHAPE_MSG[sp.error] || SHAPE_MSG.shape_save : null);

/** the pitch sheet's section: his card for this pitch, and the form to pick one */
export function ShapeSection({ pitch, s, c, ready }: { pitch: { id: string; kind: string; name: string }; s: PitchShape; c: WordsCtx; ready: boolean }) {
  const cards = cardsFor(pitch.kind), cur = s.state === "said" || s.state === "both" ? s : null;
  return (
    <section aria-labelledby="pw-h" className="pw-sec">
      <h3 id="pw-h">How it moves, in his words</h3>
      <p className="sub">{cur ? <>Picked: <strong>{shapeWords(cur.card, cur.how)}</strong> ({byWho(cur.by)}).</> : "Nothing picked yet."}{s.state === "none" && s.stale ? ` His earlier pick (${s.stale.word}) was for a ${KIND_NAME[s.stale.kind]}; this pitch is now a ${KIND_NAME[pitch.kind as keyof typeof KIND_NAME] || "different kind"}.` : ""} Words only: it is never drawn on the movement map and the engine doesn’t use it.</p>
      {!ready ? <p className="sub">Shapes in words aren’t switched on for this team yet.</p> : !c.edit ? <p className="sub">Only his own account and his coaches who review uploads can set his shapes.</p> : !cards.length ? null : (<>
        <form action={setShape} className="pw-form">
          <Hidden c={c} pitch={pitch.id} />
          <fieldset className="pw-cards">
            <legend>What does his {pitch.name} do?</legend>
            {cards.map((k) => (
              <label key={k.id} className={`pw-card${k.tag === null ? " pw-words" : ""}`}>
                <input type="radio" name="card" value={k.id} defaultChecked={cur?.card.id === k.id} required />
                <span className="pw-word">{k.word}</span>
                <span className="pw-help">{k.help}{k.tag === null ? <span className="pw-flag">{WORDS_ONLY_LABEL}</span> : null}</span>
              </label>
            ))}
          </fieldset>
          <fieldset className="pw-how">
            <legend>How much? <span className="pv-opt">(optional)</span></legend>
            <label><input type="radio" name="how" value="" defaultChecked={!cur?.how} />Not said</label>
            {HOW_MUCH.map((h) => <label key={h}><input type="radio" name="how" value={h} defaultChecked={cur?.how === h} />{h}</label>)}
          </fieldset>
          <button type="submit" className="pv-btn">Save</button>
        </form>
        {cur ? <form action={clearShape} className="pw-clear"><Hidden c={c} pitch={pitch.id} /><button type="submit" className="pv-link pv-tap">Clear his pick</button></form> : null}
      </>)}
    </section>
  );
}

const SLOT_MSG: Record<string, string> = { saved: "Arm slot saved.", cleared: "Arm slot cleared.", not_allowed: "Only his own account and his coaches who review uploads can set his arm slot.",
  pick: "Pick an arm slot first.", slot: "That isn’t one of the four arm slots.", save: "That didn’t work. Try again, or reload the page." };

/** the dashboard card: his arm slot (with its form) and, per pitch, what he said, with a way into the pitch's sheet */
export function WordsCard({ P, slot, pitches, shapes, c, hrefPitch, sp, wide }: {
  P: Perceived; slot: SlotView; pitches: { id: string; name: string; kind: string }[]; shapes: Map<string, PitchShape>; c: WordsCtx;
  hrefPitch: (id: string) => string; sp: { slot_ok?: string; slot_error?: string }; wide: boolean }) {
  const msg = sp.slot_ok ? SLOT_MSG[sp.slot_ok] : sp.slot_error ? SLOT_MSG[sp.slot_error] || SLOT_MSG.save : "";
  return (
    <section className={`pd-card pw ${wide ? "w12" : "w7"}`} aria-labelledby="h-words">
      <header className="card-head"><h2 id="h-words">In his words</h2><p>What he says his pitches do, and his arm slot. Never drawn on the movement map; the engine doesn’t use it.</p></header>
      {!P.ready ? <p className="sub">Shapes in words aren’t switched on for this team yet.</p> : (<>
        <h3 className="pw-h3">Arm slot</h3>
        <p className="sub">{slot.pick ? <>He said <strong>{slot.pick}</strong> ({byWho(slot.by)}).</> : "No arm slot picked yet."}</p>
        <div role="status" className="pw-msg">{msg}</div>
        {c.edit ? (
          <form action={setSlot} className="pw-slot">
            <Hidden c={c} /><input type="hidden" name="at" value="slot" />
            <fieldset><legend className="sr">Arm slot</legend>
              {SLOTS4.map((s) => <label key={s}><input type="radio" name="slot" value={s} defaultChecked={slot.pick === s} required />{s}</label>)}
            </fieldset>
            <button type="submit" className="pv-btn">Save arm slot</button>
          </form>) : null}
        {c.edit && slot.pick ? <form action={clearSlot} className="pw-clear"><Hidden c={c} /><input type="hidden" name="at" value="slot" /><button type="submit" className="pv-link pv-tap">Clear the arm slot</button></form> : null}
        <h3 className="pw-h3">Pitches</h3>
        {pitches.length ? (
          <ul className="pw-list">
            {pitches.map((p) => { const s = shapes.get(p.id), said = s && (s.state === "said" || s.state === "both") ? s : null; return (
              <li key={p.id}>
                <span className="pw-name"><i className={`chip ${kindCls(p.kind)}`} aria-hidden="true">{p.kind}</i>{p.name}</span>
                <span className="pw-said">{said ? shapeWords(said.card, said.how) : <span className="few-line">nothing picked</span>}</span>
                <Link href={`${hrefPitch(p.id)}#pw-h`} scroll={false} className="pw-go">{c.edit ? (said ? "Change" : "Pick a shape") : "Open"}<span className="sr">: {p.name}</span></Link>
              </li>); })}
          </ul>) : <p className="sub">No pitches in his arsenal yet.</p>}
      </>)}
    </section>
  );
}
