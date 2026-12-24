import type { NextRequest } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { gamesOf, myTeams } from "@/lib/team";
import { abilities } from "@/lib/nav";
import { gameAppUrl, makeHandoff } from "@/lib/handoff";
import { goTo } from "@/lib/site";

// Start (or resume) a planned game on this device. The game app is a separate page with its own sign-in, so this hands it
// one that works once, for two minutes (lib/handoff.ts).
// Whether the game may open on this device (one device per game) is the game app's check, against the record it pulls.
export async function GET(req: NextRequest, { params }: { params: Promise<{ team: string; game: string }> }) {
  const { team, game } = await params;
  const back = (q: string) => goTo(`/app/t/${team}/games/${game}?${q}`);
  const user = await getUser();
  if (!user) return goTo(`/login?next=${encodeURIComponent(`/app/t/${team}/games/${game}`)}`);
  if (!/^[0-9a-f-]{36}$/.test(team) || !/^[a-z]{3}_[0-9a-z]{10,40}$/.test(game)) return back("error=missing");
  const t = (await myTeams()).find((x) => x.team_id === team);
  if (!t || !abilities(t).callGames) return back("error=not_allowed");
  if (!t.active) return back("error=locked");
  const g = (await gamesOf(team)).find((x) => x.id === game);
  if (!g) return back("error=missing");
  if (g.status === "final") return back("error=over");

  // without a hand-off (no server key on this deployment) the game app asks for the password itself
  const res = goTo(gameAppUrl({ game, team, name: t.team_name }, await makeHandoff(user)));
  res.headers.set("Cache-Control", "no-store");
  // Referrer-Policy: no-referrer comes from next.config.ts
  return res;
}
