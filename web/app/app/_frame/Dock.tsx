"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Icon, type IconName } from "./Icon";

type Item = { key: string; href: string; icon: IconName; short: string; label: string; badge?: number; external?: boolean; phoneMore?: boolean };

// The dock: the launcher's tiles kept at hand inside every screen. On the launcher itself the tiles are the
// navigation, so the dock steps aside there (except on an iPad or phone, where it's the only way around).
// On a phone (640 px and under) the items marked phoneMore leave the bar and sit in a "More" menu (Drew's ruling 5,
// Dec 17); on a wider screen the More button is hidden and every item shows, as before.
export function Dock({ items, home }: { items: Item[]; home: string }) {
  const path = usePathname() || "";
  const at = (href: string) => { const h = href.split("?")[0]; return h === home ? path === home : path === h || path.startsWith(h + "/"); };
  const more = items.filter((x) => x.phoneMore);
  const [open, setOpen] = useState(false);
  const menuId = useId(), btn = useRef<HTMLButtonElement>(null), menu = useRef<HTMLElement>(null);
  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => {
    if (!open) return;
    menu.current?.querySelector<HTMLElement>("a")?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); btn.current?.focus(); } };
    const click = (e: PointerEvent) => { const t = e.target as Node; if (!menu.current?.contains(t) && !btn.current?.contains(t)) setOpen(false); };
    document.addEventListener("keydown", key); document.addEventListener("pointerdown", click);
    return () => { document.removeEventListener("keydown", key); document.removeEventListener("pointerdown", click); };
  }, [open]);
  const inMore = more.find((x) => at(x.href));
  const badge = more.reduce((a, x) => a + (x.badge || 0), 0);
  return (
    <>
      <nav className="pq-dock glass" aria-label="Screens" data-home={path === home ? "1" : undefined}>
        {items.map((x) => {
          const inner = <><Icon name={x.icon} /><span>{x.short}</span>{x.badge ? <i className="dot" aria-label={`${x.badge} waiting`} /> : null}</>;
          const cls = x.phoneMore ? "dock-more-item" : undefined;
          return x.external
            ? <a key={x.key} className={cls} href={x.href} title={x.label}>{inner}</a>
            : <Link key={x.key} className={cls} href={x.href} aria-current={at(x.href) ? "page" : undefined} title={x.label}>{inner}</Link>;
        })}
        {more.length ? (
          <button ref={btn} type="button" className="dock-more-btn" aria-expanded={open} aria-controls={menuId} data-current={inMore ? "1" : undefined} onClick={() => setOpen((o) => !o)}>
            <Icon name="more" /><span>More</span>{inMore ? <span className="sr"> ({inMore.short} is open)</span> : null}
            {badge ? <i className="dot" aria-label={`${badge} waiting`} /> : null}
          </button>
        ) : null}
      </nav>
      {more.length ? (
        <nav ref={menu} id={menuId} aria-label="More screens" className="pq-menu glass dock-more-menu" hidden={!open}
          onBlur={(e) => { const t = e.relatedTarget as Node | null; if (t && !menu.current?.contains(t) && !btn.current?.contains(t)) setOpen(false); }}>
          {more.map((x) => x.external
            ? <a key={x.key} href={x.href} onClick={() => setOpen(false)}><span className="dm-row"><Icon name={x.icon} />{x.label}</span></a>
            : <Link key={x.key} href={x.href} aria-current={at(x.href) ? "page" : undefined} onClick={() => setOpen(false)}><span className="dm-row"><Icon name={x.icon} />{x.label}</span></Link>)}
        </nav>
      ) : null}
    </>
  );
}
