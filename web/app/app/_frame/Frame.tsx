import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { signOut } from "@/app/login/actions";
import { Ball, Icon } from "./Icon";
import { Night } from "./Night";
import { Entry } from "./Entry";
import { Dock } from "./Dock";
import { Motion } from "./Motion";
import type { NavItem } from "@/lib/nav";
import { portalFonts } from "@/app/portal-font";

export type SwitchItem = { href: string; label: string; sub?: string };

// The signed-in frame: the night ballpark, a glass bar (the mark, which organization and team you're in, a switcher
// when you're on more than one, the account menu) and the dock. Pages render inside.
export function Frame({ children, org, current, switchTo = [], dock, home, email, off, end, brandHref = "/app", entry }: {
  children: ReactNode; org?: string; current?: string; switchTo?: SwitchItem[]; dock?: NavItem[]; home?: string; email?: string | null; off?: string; end?: ReactNode; brandHref?: string; entry?: boolean;
}) {
  return (
    <div className={`pq ${portalFonts}${entry ? " is-entry" : ""}`}>
      <a href="#main" className="pq-skip">Skip to content</a>
      {entry ? <Entry /> : <Night />}
      {/* (it reads the path, which is request-time data on a dynamic route: this Next streams it in under Suspense) */}
      <Suspense fallback={null}><Motion /></Suspense>
      <div className={`pq-frame${dock && dock.length ? "" : " no-dock"}`}>
        {/* the way in has no bar: with the iPad's keyboard up only the bar's empty bottom edge showed. A mark, and the way out */}
        {entry ? <header className="pq-mark"><Link href="/" className="pq-brand" aria-label="PitchIQ home"><Ball /> <span>PitchIQ</span></Link></header> : <header className="pq-bar">
          <div className="pq-bar-in glass">
            <Link href={brandHref} className="pq-brand" aria-label="PitchIQ, your teams"><Ball /> <span>PitchIQ</span></Link>
            {current ? (
              <div className="pq-scope">
                {org ? <span className="pq-scope-org">{org}</span> : null}
                {switchTo.length ? (
                  <details className="pq-switch">
                    <summary aria-label={`${current}: switch team`}>{current} <Icon name="chevron" size={16} /></summary>
                    <div className="pq-menu glass">
                      {switchTo.map((x) => <Link key={x.href} href={x.href}>{x.label}{x.sub ? <small>{x.sub}</small> : null}</Link>)}
                      <hr /><Link href="/app">All your teams</Link>
                    </div>
                  </details>
                ) : <b className="pq-switch-one">{current}</b>}
              </div>
            ) : null}
            <div className="pq-bar-end">
              {off ? <span className="pq-off" role="status">{off}</span> : null}
              {end}
              {email !== undefined ? (
                <details className="pq-switch pq-me">
                  <summary aria-label="Your account">{(email || "?").slice(0, 1).toUpperCase()}</summary>
                  <div className="pq-menu glass">
                    <span className="who">{email}</span>
                    <Link href="/app">Your teams</Link>
                    <Link href="/app/exports">Data downloads</Link>
                    <Link href="/app/password">Change password</Link>
                    <hr />
                    <form action={signOut}><button type="submit">Sign out</button></form>
                  </div>
                </details>
              ) : null}
            </div>
          </div>
        </header>}
        {dock && dock.length ? <Dock items={dock} home={home || ""} /> : null}
        <main className="pq-main" id="main" tabIndex={-1}>{children}</main>
      </div>
    </div>
  );
}
