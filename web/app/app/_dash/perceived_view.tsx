import "server-only";
import Link from "next/link";
import { cardsFor, KIND_NAME, HOW_MUCH, SLOTS4, WORDS_ONLY_LABEL, sideWords, type Card } from "@/lib/shape_cards";
import { saidLabel, clearLabel, type Perceived, type PitchShape, type SlotView } from "@/lib/perceived";
import { compare, type RecordTag } from "@/lib/record_shape";
import { setShape, clearShape, setSlot, clearSlot } from "./perceived_actions";

// Perceived shape and arm slot (analytics A4, Drew's seventh set; the card is "Shapes in words"): words for what a pitch does, and his arm
// slot. Words only (ruling 1): no movement numbers, no bands, never a dot on the movement map. Portal only (ruling 6):
// none of it reaches the game app or the engine. Who may change it is the database's rule (his own account, or a coach
// who reviews uploads); the page shows the form only to them.
const KINDS6 = ["FB", "SI", "FC", "SL", "CB", "CH"];
const kindCls = (k: string) => `k-${KINDS6.includes(k) ? k : "FB"}`;
export const shapeWords = (card: Card, how: string | null) => `${card.word}${how ? `, ${how}` : ""}`;
// A4f (Drew's eighth set, ruling 2): the label follows who set the pick (lib/perceived.ts saidLabel): "You said" / "He
// said" for his own pick, "Your coach said" / "Coach set" for a coach's. Who set it is in the label, so no "(set by …)".
// Merge pass (ninth set, ruling 2): the clear button follows it too (clearLabel), and the headings are neutral ("Shapes in
// words", "How it moves, in words"), since the pick under them may be his or a coach's.
type By = "player" | "coach";
/** A4f (eighth set, ruling 3): the pitch's own tag in his record (the one the engine uses), a line of its own beside what
 *  was said. A tag with no matching bundle tag for that kind is shown in words only. */
export const RecordLine = ({ rec, asPlayer }: { rec: RecordTag; asPlayer: boolean }) =>
  <span className="pw-rec">In {asPlayer ? "your" : "his"} record: <strong>{rec.card ? rec.card.word : rec.tag}</strong>{rec.card ? null : <> ({WORDS_ONLY_LABEL})</>}</span>;
/** A4f (eighth set, ruling 1, question 3): a pitch whose only uploads are marked developing counts as measured, and says so */
const lower = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
const DevTag = () => <span className="pw-dev">developing</span>;
/** who the chips under the map come from, for the line above them: "you", "your coach", "he", "a coach", or both */
const whoSaid = (bys: By[], asPlayer: boolean) => {
  const p = bys.includes("player"), c = bys.includes("coach");
  return asPlayer ? (p && c ? "what you and your coach said" : c ? "what your coach said" : "what you said")
    : p && c ? "what he said and a coach set" : c ? "what a coach set" : "what he said";
};
export type WordsCtx = { team: string; pitcher: string; edit: boolean; w: string; src: string; asPlayer: boolean };

/** ruling 1: a pitch with only a perceived shape is a labeled chip, never a dot or a band */
export function SaidChip({ card, how, asPlayer, by, name, kind }: { card: Card; how: string | null; asPlayer: boolean; by: By; name?: string; kind?: string }) {
  return (
    <span className="pw-chip">
      {kind ? <i className={`chip ${kindCls(kind)}`} aria-hidden="true">{kind}</i> : null}
      {name ? <span className="pw-chip-name">{name}</span> : null}
      <span className="pw-chip-said">{saidLabel(asPlayer, by)}: {shapeWords(card, how)}</span>
    </span>
  );
}
/** ruling 5: once his uploads measure the pitch, what he said is only a muted line, never in a number */
export const SaidMuted = ({ card, how, asPlayer, by }: { card: Card; how: string | null; asPlayer: boolean; by: By }) =>
  <span className="pw-muted">{saidLabel(asPlayer, by)}: {shapeWords(card, how)}</span>;

/** the Arsenal card's line under the movement map: chips for pitches he only described, a muted line for measured ones */
export function ArsenalWords({ pitches, shapes, asPlayer, dev = new Set() }: { pitches: { id: string; name: string; kind: string }[]; shapes: Map<string, PitchShape>; asPlayer: boolean; dev?: Set<string> }) {
  const only = pitches.filter((p) => shapes.get(p.id)?.state === "said"), both = pitches.filter((p) => shapes.get(p.id)?.state === "both");
  if (!only.length && !both.length) return null;
  return (
    <div className="pw-ars">
      {only.length ? (<>
        <p className="sub">No upload of {only.length === 1 ? "this pitch" : "these pitches"} yet, so only {whoSaid(only.map((p) => (shapes.get(p.id) as Extract<PitchShape, { state: "said" }>).by), asPlayer)}. Words only, never on the map.</p>
        <ul className="pw-chips" aria-label="Said in words">{only.map((p) => { const s = shapes.get(p.id) as Extract<PitchShape, { state: "said" }>; return <li key={p.id}><SaidChip card={s.card} how={s.how} asPlayer={asPlayer} by={s.by} name={p.name} kind={p.kind} /></li>; })}</ul>
      </>) : null}
      {both.length ? <p className="sub pw-muted-line">Measured from {asPlayer ? "your" : "his"} uploads; {both.map((p, i) => { const s = shapes.get(p.id) as Extract<PitchShape, { state: "both" }>; return <span key={p.id}>{i ? "; " : ""}{p.name}{dev.has(p.id) ? <> <DevTag /></> : null}: {lower(saidLabel(asPlayer, s.by))} {shapeWords(s.card, s.how)}</span>; })}.</p> : null}
    </div>
  );
}
const Hidden = ({ c, pitch }: { c: WordsCtx; pitch?: string }) => (<>
  <input type="hidden" name="team" value={c.team} /><input type="hidden" name="pitcher" value={c.pitcher} />
  {pitch ? <input type="hidden" name="pitch" value={pitch} /> : null}
  <input type="hidden" name="w" value={c.w} /><input type="hidden" name="src" value={c.src} />
</>);

// A4e: on his own screen every line speaks to him ("you"), on a coach's about him ("he"); the coach's wording is unchanged
const SHAPE_MSG = (me: boolean): Record<string, string> => ({
  shape_saved: `Saved. It shows as ${me ? "what you said" : "“Coach set”"}, in words only.`, shape_cleared: "Cleared.",
  shape_not_allowed: me ? "Only your own account and your coaches who review uploads can set your shapes." : "Only his own account and his coaches who review uploads can set his shapes.", shape_pick: "Pick a card first.",
  shape_pitch: `That isn’t one of ${me ? "your" : "his"} pitches.`, shape_kind: "That card isn’t one for this kind of pitch.", shape_card: "That isn’t one of the cards. Pick one from the list.",
  shape_slot: "That didn’t work. Try again, or reload the page.", shape_save: "That didn’t work. Try again, or reload the page.",
});
/** the sheet's status line for a shape save, if this visit came back from one */
export const shapeMsg = (sp: { ok?: string; error?: string }, me = false) => { const M = SHAPE_MSG(me); return (sp.ok && M[sp.ok]) || (sp.error && sp.error.startsWith("shape_") ? M[sp.error] || M.shape_save : null); };

/** the pitch sheet's section: his card for this pitch, and the form to pick one */
export function ShapeSection({ pitch, s, c, ready, devOnly = false, rec = null, fitOn = false }: { pitch: { id: string; kind: string; name: string }; s: PitchShape; c: WordsCtx; ready: boolean; devOnly?: boolean; rec?: RecordTag | null; fitOn?: boolean }) {
  const cards = cardsFor(pitch.kind), cur = s.state === "said" || s.state === "both" ? s : null;
  const his = c.asPlayer ? "your" : "his", His = c.asPlayer ? "Your" : "His";
  // A4c review 3: when every upload of it is marked developing, they still count as measured (ruling 5), but Shape over
  // time leaves them out, so say where they are instead of pointing at a shape that isn't drawn
  const measured = devOnly ? `${His} only uploads of this pitch are marked developing (hollow on the movement map, left out of Shape over time); they still count as measured` : `${His} uploads measure this pitch`;
  return (
    <section aria-labelledby="pw-h" className="pw-sec">
      <h3 id="pw-h">How it moves, in words</h3>
      {s.state === "said" ? <p className="pw-now"><SaidChip card={s.card} how={s.how} asPlayer={c.asPlayer} by={s.by} /> <span className="sub">{s.card.side === "none" ? "Little side-to-side movement" : `Breaks ${sideWords(s.card.side, c.asPlayer)}`}.</span></p>
        : s.state === "both" ? <p className="sub"><SaidMuted card={s.card} how={s.how} asPlayer={c.asPlayer} by={s.by} />. {measured}, so what they measure is what counts; the two are never put together in one number.</p>
        : s.state === "measured" ? <p className="sub">{measured}. Nothing picked in words.</p>
        : <p className="sub">Nothing picked yet.{s.stale ? ` ${His} earlier pick (${s.stale.word}) was for a ${KIND_NAME[s.stale.kind]}; this pitch is now a ${KIND_NAME[pitch.kind as keyof typeof KIND_NAME] || "different kind"}.` : ""}</p>}
      {rec ? (() => { const k = compare(rec, cur ? cur.card.id : null); return (
        <p className="sub pw-recline"><RecordLine rec={rec} asPlayer={c.asPlayer} />. {!rec.card
          // review 2: a tag the bundle has no tag for is blanked by the iPad before the engine sees it, and fitShape lets it
          // match no note; say so, never "the tag the engine uses"
          ? `The engine has no tag by this name for this kind of pitch, so it doesn’t use it${fitOn ? "; while it is in the record, fit notes don’t use this pitch’s shape" : ""}.`
          : k === "differ" ? (fitOn ? "The pick and the record differ; fit notes follow the record, which is what the engine uses." : "The pick and the record differ; the record is what the engine uses.") : k === "agree" ? "The pick and the record agree." : "This is the tag the engine uses."}</p>); })() : null}
      <p className="sub">Words only: {cur ? "the pick" : "a pick"} is never drawn on the movement map and the engine doesn’t use it.</p>
      {!ready ? <p className="sub">Shapes in words aren’t switched on for this team yet.</p> : !c.edit ? <p className="sub">{SHAPE_MSG(c.asPlayer).shape_not_allowed}</p> : !cards.length ? <p className="sub">{His} record doesn’t say what kind of pitch this is, so there are no cards for it. Set its kind on the iPad first.</p> : (<>
        <form action={setShape} className="pw-form">
          <Hidden c={c} pitch={pitch.id} />
          <fieldset className="pw-cards">
            <legend>What does {his} {pitch.name} do?</legend>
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
        {cur ? <form action={clearShape} className="pw-clear"><Hidden c={c} pitch={pitch.id} /><button type="submit" className="pv-link pv-tap">{clearLabel(c.asPlayer, cur.by)}</button></form> : null}
      </>)}
    </section>
  );
}

const SLOT_MSG = (me: boolean): Record<string, string> => ({ saved: "Arm slot saved.", cleared: "Arm slot cleared.", not_allowed: me ? "Only your own account and your coaches who review uploads can set your arm slot." : "Only his own account and his coaches who review uploads can set his arm slot.",
  pick: "Pick an arm slot first.", slot: "That isn’t one of the four arm slots.", save: "That didn’t work. Try again, or reload the page." });

/** the dashboard card: his arm slot (with its form) and, per pitch, what he said, with a way into the pitch's sheet */
export function WordsCard({ P, slot, pitches, shapes, c, hrefPitch, sp, wide, dev = new Set(), rec = new Map() }: {
  P: Perceived; slot: SlotView; pitches: { id: string; name: string; kind: string }[]; shapes: Map<string, PitchShape>; c: WordsCtx;
  hrefPitch: (id: string) => string; sp: { slot_ok?: string; slot_error?: string }; wide: boolean; dev?: Set<string>; rec?: Map<string, RecordTag | null> }) {
  const M = SLOT_MSG(c.asPlayer), msg = sp.slot_ok ? M[sp.slot_ok] : sp.slot_error ? M[sp.slot_error] || M.save : "";
  return (
    <section className={`pd-card pw ${wide ? "w12" : "w7"}`} aria-labelledby="h-words">
      <header className="card-head"><h2 id="h-words">Shapes in words</h2><p>{c.asPlayer ? "What your pitches do and your arm slot, as you or your coach picked them." : "What his pitches do and his arm slot, as he or a coach picked them."} Never drawn on the movement map; the engine doesn’t use it.</p></header>
      {!P.ready ? <p className="sub">Shapes in words aren’t switched on for this team yet.</p> : (<>
        <h3 className="pw-h3">Arm slot</h3>
        {slot.measured ? (<>
          <p className="pw-meas">Measured release height: about {slot.measured.ft.toFixed(1)} ft <span className="sub">(from {slot.measured.n} upload {slot.measured.n === 1 ? "pitch" : "pitches"})</span></p>
          {slot.pick ? <p className="sub"><span className="pw-muted">{saidLabel(c.asPlayer, slot.by)}: {slot.pick}</span>, superseded by the measured release height.</p> : null}
        </>) : <p className="sub">{slot.pick ? <><strong>{saidLabel(c.asPlayer, slot.by)}: {slot.pick}</strong>.</> : "No arm slot picked yet."}</p>}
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
            {pitches.map((p) => { const s = shapes.get(p.id), picked = s?.state === "said" || s?.state === "both"; return (
              <li key={p.id}>
                <span className="pw-name"><i className={`chip ${kindCls(p.kind)}`} aria-hidden="true">{p.kind}</i>{p.name}</span>
                <span className="pw-said">{s?.state === "said" ? <SaidChip card={s.card} how={s.how} asPlayer={c.asPlayer} by={s.by} /> : s?.state === "both" ? <>Measured from {c.asPlayer ? "your" : "his"} uploads{dev.has(p.id) ? <> <DevTag /></> : null} · <SaidMuted card={s.card} how={s.how} asPlayer={c.asPlayer} by={s.by} /></> : s?.state === "measured" ? <>Measured from {c.asPlayer ? "your" : "his"} uploads{dev.has(p.id) ? <> <DevTag /></> : null}</> : <span className="few-line">nothing picked</span>}{rec.get(p.id) ? <> · <RecordLine rec={rec.get(p.id)!} asPlayer={c.asPlayer} /></> : null}</span>
                <Link href={`${hrefPitch(p.id)}#pw-h`} scroll={false} className="pw-go">{c.edit ? (picked ? "Change" : "Pick a shape") : "Open"}<span className="sr">: {p.name}</span></Link>
              </li>); })}
          </ul>) : <p className="sub">No pitches in {c.asPlayer ? "your" : "his"} arsenal yet.</p>}
      </>)}
    </section>
  );
}
