"use client";
import { useEffect } from "react";

// So the portal's icon opens with no signal: its worker sends a page that can't load to the game app, and for a coach who
// calls games the game app is put on this device too (game), before it's ever opened. Neither worker keeps a portal page.
export function Offline({ game = false }: { game?: boolean }) {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const [url, scope] = game ? ["/app/game/sw.js", "/app/game/"] : ["/portal-sw.js", "/app"];
    navigator.serviceWorker.register(url, { scope }).catch((e) => console.warn("offline", e));
  }, [game]);
  return null;
}
