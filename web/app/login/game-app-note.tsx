"use client";
import { useEffect, useState } from "react";

// After signing out of the website: is the game app on this device still signed in? It keeps its own sign-in in this
// browser's storage (app/sync.js, meta "auth"), so it's read from there. Only the email is looked at.
type Seen = { email: string | null } | "none" | "unknown" | null;

async function gameAppSignIn(): Promise<Seen> {
  try {
    if (indexedDB.databases && !(await indexedDB.databases()).some((d) => d.name === "pitchcaller")) return "none";
    return await new Promise<Seen>((done) => {
      const r = indexedDB.open("pitchcaller");
      r.onupgradeneeded = () => { r.transaction?.abort(); done("none"); };   // it isn't on this device: don't make it
      r.onerror = () => done("unknown");
      r.onblocked = () => done("unknown");
      r.onsuccess = () => {
        const db = r.result;
        try {
          const g = db.transaction("meta", "readonly").objectStore("meta").get("auth");
          g.onsuccess = () => { db.close(); done(g.result && !g.result.deletedAt ? { email: g.result.email || null } : "none"); };
          g.onerror = () => { db.close(); done("unknown"); };
        } catch { db.close(); done("none"); }
      };
    });
  } catch { return "unknown"; }
}

export function GameAppNote() {
  const [seen, setSeen] = useState<Seen>(null);
  useEffect(() => { gameAppSignIn().then(setSeen); }, []);
  return (
    <p className="shell-note" role="status">
      You&apos;re signed out of the team pages in this browser.{" "}
      {seen === null ? null : seen === "none" ? "The game app here is signed out too."
        : seen === "unknown" ? "The game app here has its own sign-in, and it may still be on: open it and look under Setup."
          : <>The game app here is still signed in{seen.email ? <> as {seen.email}</> : null}, so a game can go on. To sign out there too, <a href="/app/game/">open it</a>, then tap Setup and Sign out.</>}
    </p>
  );
}
