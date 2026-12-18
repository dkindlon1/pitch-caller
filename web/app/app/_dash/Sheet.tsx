"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

// A pitch's detail sheet (analytics A2): a dialog over the dashboard, which stays as it was behind it (the sheet
// filters nothing). Phones: full screen with a Close button at the top; wider screens: a panel at the right. It's a
// plain link state (?pitch=), so a link opens it and Back closes it; focus moves into the sheet, stays inside it,
// Escape closes it (not while typing in a field) and focus goes back to what opened it. Close and Escape replace the
// history entry, so Back after closing doesn't reopen it. (The dashboard page itself streams inside a
// Suspense boundary, so it needs script to show at all, as in A1.)
const KEY = "pd-sheet-return";
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

export function Sheet({ label, closeHref, back, alt, focus, children }: { label: string; closeHref: string; back: string; alt: string; focus: string | null; children: React.ReactNode }) {
  const router = useRouter(), box = useRef<HTMLDivElement>(null), head = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const html = document.documentElement, before = html.style.overflow, main = document.querySelector<HTMLElement>(".pd-main");
    html.style.overflow = "hidden";
    main?.setAttribute("inert", "");
    // focus goes back to whatever opened it: the arsenal card, or the widget's link to the pitch (else either, if present)
    const from = document.activeElement?.id || "";
    try { sessionStorage.setItem(KEY, JSON.stringify(from === back || from === alt ? [from] : [back, alt])); } catch {}
    if (!box.current?.contains(document.activeElement)) head.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        const t = e.target as HTMLElement | null;
        if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) { t.blur(); head.current?.focus(); return; }   // first Escape leaves the field; a second closes
        e.preventDefault(); router.replace(closeHref, { scroll: false }); return;
      }
      if (e.key !== "Tab" || !box.current) return;
      const f = [...box.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((x) => x.offsetParent !== null || x === document.activeElement);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === head.current)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("keydown", key); html.style.overflow = before; main?.removeAttribute("inert"); };
  }, [closeHref, back, alt, router]);
  // after a mark, an unmark or the remove question, focus the message or the question (the page was replaced under it)
  // (keyed on the whole query, so two results in a row that both focus the message still move focus)
  const q = useSearchParams().toString();
  useEffect(() => { if (focus) document.getElementById(focus)?.focus(); }, [focus, q]);
  return (
    <div className="pv-layer">
      <Link href={closeHref} replace scroll={false} className="pv-scrim" aria-hidden="true" tabIndex={-1} />
      <div ref={box} className="pv-sheet" role="dialog" aria-modal="true" aria-labelledby="pv-title">
        <div className="pv-top">
          <h2 id="pv-title" ref={head} tabIndex={-1}>{label}</h2>
          <Link href={closeHref} replace scroll={false} className="pv-close">Close<span className="sr"> {label}</span></Link>
        </div>
        {children}
      </div>
    </div>
  );
}

/** After the sheet closes, focus goes back to the card that opened it (the card's id was kept when the sheet opened). */
export function ReturnFocus() {
  useEffect(() => {
    let ids: string[] = [];
    try { ids = JSON.parse(sessionStorage.getItem(KEY) || "[]"); sessionStorage.removeItem(KEY); } catch {}
    for (const id of ids) { const el = document.getElementById(id); if (el) { el.focus({ preventScroll: false }); break; } }
  }, []);
  return null;
}
