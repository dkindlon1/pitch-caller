import type { NextRequest } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { myTeams } from "@/lib/team";
import { abilities } from "@/lib/nav";
import { gameAppUrl, makeHandoff } from "@/lib/handoff";
import { goTo } from "@/lib/site";

// The portal's Game app button: opens the game app signed in as the same person, on this team (lib/handoff.ts). What's
// already on the device is the game app's to protect: it never switches teams or accounts quietly.
export async function GET(_req: NextRequest, { params }: { params: Promise<{ team: string }> }) {
  const { team } = await params;
  if (!/^[0-9a-f-]{36}$/.test(team)) return goTo("/app");
  const user = await getUser();
  if (!user) return goTo(`/login?next=${encodeURIComponent(`/app/t/${team}`)}`);
  const t = (await myTeams()).find((x) => x.team_id === team);
  if (!t || !abilities(t).callGames) return goTo(`/app/t/${team}`);
  const res = goTo(gameAppUrl({ team, name: t.team_name }, await makeHandoff(user)));
  res.headers.set("Cache-Control", "no-store");
  return res;
}
