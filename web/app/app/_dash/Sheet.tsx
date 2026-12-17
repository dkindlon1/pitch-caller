"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

// A pitch's detail sheet (analytics A2): a dialog over the dashboard, which stays as it was behind it (the sheet
// filters nothing). Phones: full screen with a Close button at the top; wider screens: a panel at the right. It's a
// plain link state (?pitch=), so a link opens it and Back closes it; focus moves into the sheet, stays inside it,
// Escape closes it and focus goes back to the pitch card that opened it. (The dashboard page itself streams inside a
// Suspense boundary, so it needs script to show at all, as in A1.)
const KEY = "pd-sheet-return";
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

export function Sheet({ label, closeHref, back, children }: { label: string; closeHref: string; back: string; children: React.ReactNode }) {
  const router = useRouter(), box = useRef<HTMLDivElement>(null), head = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const html = document.documentElement, before = html.style.overflow, main = document.querySelector<HTMLElement>(".pd-main");
    html.style.overflow = "hidden";
    main?.setAttribute("inert", "");
    try { sessionStorage.setItem(KEY, back); } catch {}
    if (!box.current?.contains(document.activeElement)) head.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); router.push(closeHref, { scroll: false }); return; }
      if (e.key !== "Tab" || !box.current) return;
      const f = [...box.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((x) => x.offsetParent !== null || x === document.activeElement);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === head.current)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("keydown", key); html.style.overflow = before; main?.removeAttribute("inert"); };
  }, [closeHref, back, router]);
  return (
    <div className="pv-layer">
      <Link href={closeHref} scroll={false} className="pv-scrim" aria-hidden="true" tabIndex={-1} />
      <div ref={box} className="pv-sheet" role="dialog" aria-modal="true" aria-labelledby="pv-title">
        <div className="pv-top">
          <h2 id="pv-title" ref={head} tabIndex={-1}>{label}</h2>
          <Link href={closeHref} scroll={false} className="pv-close">Close<span className="sr"> {label}</span></Link>
        </div>
        {children}
      </div>
    </div>
  );
}

/** After the sheet closes, focus goes back to the card that opened it (the card's id was kept when the sheet opened). */
export function ReturnFocus() {
  useEffect(() => {
    let id: string | null = null;
    try { id = sessionStorage.getItem(KEY); sessionStorage.removeItem(KEY); } catch {}
    if (id) document.getElementById(id)?.focus({ preventScroll: false });
  }, []);
  return null;
}
