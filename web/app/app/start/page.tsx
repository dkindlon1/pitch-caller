import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Shell } from "../../shell";

export const metadata: Metadata = { title: "Quick start · PitchIQ", robots: { index: false } };

// One page a new coach can follow alone (go-live fix 11). Every name in bold is a button, a field or a line on the real
// screen: tests/quick_start_e2e.js reads them from this page and follows them in the game app, so a renamed button fails there.
const STEPS: { title: string; body: ReactNode }[] = [
  { title: "Put it on the iPad’s home screen", body: <>
    <p>On the iPad, open this page in Safari and tap <Link href="/app/game/" prefetch={false}>Open the game app</Link>. Tap Safari’s Share button, then Add to Home Screen, then Add.</p>
    <p>From now on, open PitchIQ from that icon, not from Safari. The icon keeps its own sign-in and its own copy of your games.</p></> },
  { title: "Sign in", body: <>
    <p>Open the icon while you have a signal. Type your <b>Email</b> and <b>Password</b>, tap <b>Sign in</b>, then tap your team’s name.</p></> },
  { title: "Add your pitchers", body: <>
    <p>Open <b>Roster</b> at the top and tap <b>Add your first pitcher</b>. Type his <b>Name</b> and <b>Number</b>, set how he throws, then fix his pitches under Arsenal.</p>
    <p>For the next one, tap <b>Add a pitcher</b>. Pitchers you added on your team’s page here are already in the list.</p></> },
  { title: "Confirm the strike grades", body: <>
    <p>Still in Roster, each pitch has a strike grade from 1 to 10: how often he throws it for a strike. Type your own, or tap <b>Confirm the suggested grades</b>.</p>
    <p>Do it for each pitcher, until it says <b>Every strike grade is confirmed</b>. He can’t pitch in a game before that. If you skip one, the app asks again when you bring him in.</p></> },
  { title: "Get ready for offline", body: <>
    <p>On game day, while you’re on Wi-Fi, open <b>Setup</b>. Pick <b>High school</b> or <b>Travel ball</b>, then <b>Home</b> or <b>Away</b>. Fill in their lineup if you have it: which side each hitter bats is enough.</p>
    <p>Tap <b>Get ready for offline</b> and wait for <b>Ready as of</b> with the time. If it says Not ready, the lines with a ! say what’s missing: fix them and tap again.</p></> },
  { title: "Start a game", body: <>
    <p>Open <b>Game</b>. Under <b>Who’s pitching?</b> tap your starter, then tap <b>Start the game</b>. If you got ready today, this works with no signal.</p>
    <p>The call is on the screen. After each pitch tap what happened: <b>Ball</b>, <b>Called strike</b>, <b>Swinging strike</b>, <b>Foul</b> or <b>In play</b>. The next call comes up by itself.</p>
    <p>To change pitchers, tap <b>Coach</b>, then <b>Pitching change</b>, then the new pitcher. Anyone on the roster can come in.</p></> },
  { title: "Finish and sync", body: <>
    <p>After the last out, tap <b>Menu</b>, then <b>End game</b> twice.</p>
    <p>Back on Wi-Fi, open <b>Setup</b> and tap <b>Sync now</b>, near the bottom. <b>Nothing waiting to go up</b> means every pitch is saved, and the game shows on your team’s page here under Recent games.</p></> },
];

export default function QuickStart() {
  return (
    <Shell title="Quick start" actions={<Link href="/app" className="shell-btn text">Your teams</Link>}>
      <p className="shell-note">From a new account to your first game. Do steps 1 to 4 at home, the day before if you can.</p>
      <ol className="pq-steps">
        {STEPS.map((s, i) => (
          <li key={s.title} className="pq-panel" data-step={i + 1}><h2>{i + 1}. {s.title}</h2>{s.body}</li>
        ))}
      </ol>
      <p className="shell-note">Your league decides whether a tablet is allowed in the dugout. Check before the game.</p>
    </Shell>
  );
}
