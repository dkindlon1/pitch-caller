# V1.4: what to check on your real iPad in Safari (job H6, Dec 12, 2026)

The automated game (web/tests/v14_game_e2e.js) plays a full 7-inning high school game in Chrome, not in Safari on an
iPad. These are the things only a real iPad can show. Use the preview site that points at the dev project, signed in
with your own account on a high school team. About 30 minutes.

## Before the game (on Wi-Fi)

1. Open the game app (`/app/game/`) in Safari and **add it to the home screen**. Open it from the home screen icon: it
   should open full screen with no Safari bar.
2. Sign in on Setup and pick your high school team. The Game screen should show the V1.4 call (pitch and aim in words),
   not the college screen.
3. On Roster, for each pitcher, tap **Confirm** on every strike grade (or type your own). On Game, nothing should block
   the start. Then, in the portal on a laptop, the pitcher's arsenal should show those grades as confirmed.
4. Setup, Game day: tap **Get ready for offline**. Every line should be "ok" except the ones you choose to skip (no
   pitch-count rule, no opponent).

## During the game

5. Call a few pitches with the keys on screen, and tap **where it went** on some of them. The buttons should be easy to
   hit with a thumb, in both landscape and portrait.
6. **He shook it off**: a new call appears. **Undo** right after: the call you shook comes back.
7. **Enter my own pitch**: pick a pitch and an aim, Use this pitch, log it. **Go back to the engine's call** returns to
   the engine.
8. **Pitch around him** on a hitter with first base open: the calls aim off the plate (chase spots).
9. **<pitch> off today** on one pitch: it stops being called until you turn it back on.
10. **Bring in <the next pitcher>**: the call is now for him.
11. **Why this call** opens the reason and **Hide why** closes it.
12. **No signal**: turn on Airplane mode mid-inning. Close the app completely (swipe it away) and open it again from
    the home screen. The game should be exactly where you left it, and you can keep calling pitches.
13. **Lock the iPad** for a minute mid-inning, then unlock it: the same pitch and count are on screen.

## After the game

14. Still in Airplane mode, tap **End game** twice: the game saves and a new one is up. **Sync now** should say there's
    no signal and keep everything.
15. Turn Airplane mode off and tap **Sync now**. Then on a laptop, in the portal: the game summary lists each pitcher.
    Each outing report's pitches, strikes, strikeouts and walks should match your own count. An undone pitch is not
    counted. Outcome tracking shows on each report.
16. Leave the app closed for a day, then open it from the home screen: the team, the staff and yesterday's game are
    still there (Safari can clear a site's data when the iPad is short on space; the home screen app is safer).

## Not on the iPad

- The watch: Safari has no Web Bluetooth, so the watch works only from Chrome on a laptop or an Android device
  (the watch plan says the same). On the iPad the game works without one.
