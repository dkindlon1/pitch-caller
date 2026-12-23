"use client";
import { useEffect } from "react";
import { siteFonts } from "../(marketing)/fonts";
import "../(marketing)/site.css";
import "../(marketing)/sections.css";

// The plain page someone sees when a screen fails to load (go-live fix 10): what to do next, never the error itself.
// Plain links on purpose: a full page load starts clean, where moving inside the broken page might not.
export function Broke({ error, home }: { error: unknown; home: { href: string; label: string } }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className={`pq pq-docpage ${siteFonts}`}>
      <title>Something went wrong | PitchIQ</title>
      <main id="main" className="pq-lost pq-wrap">
        <h1>Something went wrong.</h1>
        <p>This page didn&rsquo;t load. It&rsquo;s a problem on our side, and nothing you saved is lost. Try again; if it keeps happening, come back in a few minutes.</p>
        <p className="pq-lost-go">
          <button type="button" className="pq-cta" onClick={() => window.location.reload()}>Try again</button>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a className="pq-link" href={home.href}>{home.label}</a>
        </p>
      </main>
    </div>
  );
}
