import "server-only";
import { fitNotes, type FitPitch } from "@/lib/fit_notes";

// A4d: fit notes on the dashboard (Drew's seventh set, rulings 8 and 9). Borrowed, never measured: the card is dashed and
// hatched like Projected, with a Rule of thumb tag. The note text is all in web/lib/fit_notes.ts. Who sees it is decided
// by the caller (fitVisible); this card shows only when at least one note applies to him.
export function FitCard({ pitches, slot, hand, asPlayer, superseded = false }: { pitches: FitPitch[]; slot: string | null; hand: string; asPlayer: boolean; superseded?: boolean }) {
  const notes = fitNotes(pitches, slot, hand);
  if (!notes.length) return null;
  return (
    <section className="pd-card w12 fit" aria-labelledby="h-fit">
      <div className="pj-head">
        <div className="pj-title"><h2 id="h-fit">Pairings and arm slot</h2><span className="pj-tag">Rule of thumb</span></div>
      </div>
      <p className="sub">Borrowed from general baseball, not measured from {asPlayer ? "your" : "his"} pitches. Built from {asPlayer ? "your" : "his"} pitches, the shape tags in {asPlayer ? "your" : "his"} record (or, where it has none, the words picked for them) and {superseded ? `the arm slot ${asPlayer ? "you" : "he"} picked (${asPlayer ? "your" : "his"} release height is measured, but a height has no slot name)` : `${asPlayer ? "your" : "his"} arm slot`}.</p>
      <ul className="fit-notes">
        {notes.map((n) => <li key={n.id}><h3>{n.title}</h3><p>{n.text}</p></li>)}
      </ul>
    </section>
  );
}
