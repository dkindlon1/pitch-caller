# V1.4: what to check on your real iPad in Safari (job H6, Dec 12, 2026)

The automated game (web/tests/v14_game_e2e.js) plays a full 7-inning high school game in Chrome, not in Safari on an
iPad. These are the things only a real iPad can show. About 30 minutes, once the site below exists.

## Before you start: a site that uses the dev project, never production

Branch previews on Vercel use pitchiq-prod today (docs/PLAN_portal_2026-11-12.md). The V1.4 changes aren't in
production yet, and test games must never go there. So:

0. In Supabase, check the pitch-caller project isn't Paused (it pauses after a quiet week); restore it if it is.
1. In Vercel, for this project, add **Preview** environment variables limited to the branch `feat/v14-app`:
   `SUPABASE_URL` = `https://fpoiqnswdmyprbyhgukq.supabase.co` and `SUPABASE_PUBLISHABLE_KEY` = the dev project's
   publishable key (Supabase, pitch-caller, Settings, API keys). Give `SUPABASE_SERVICE_ROLE_KEY` an empty value for
   this branch too: otherwise it inherits the all-previews value, which is production's key. (That key wouldn't work
   against dev, so nothing reaches production either way, but with it empty the preview plainly can't send email; a few
   server-key features, like opening a game on another device, won't work on the preview.) Then redeploy the branch's
   preview. (Claude didn't do this: Vercel is yours.)
1b. If the preview asks for a Vercel login, turn off Vercel Authentication for previews while you test (Vercel,
   Settings, Deployment Protection) and back on afterwards: the home screen app keeps its own cookies and can get stuck
   on that login page.
2. On the iPad, open `<the preview's https address>/app/game/config.json` first. It must show
   `fpoiqnswdmyprbyhgukq`. If it shows `csjgwpgqxaywgspxakfs` (production), stop: don't sign in.
3. You need an account on the dev project with an active high school team (dev has its own accounts, apart from
   production's). Ask Claude to make one the way the H6 test coach was made (it needs your go and the email to use).

## Before the game (on Wi-Fi)

1. Open the game app (`<the preview's address>/app/game/`) in Safari and **add it to the home screen**, renaming it
   **PitchIQ dev** in the Add to Home Screen sheet. If the iPad already has a PitchIQ icon (production), move it out of
   the way for the session: test games must never be called in it. Open **PitchIQ dev**: it should open full screen
   with no Safari bar. From here on use only that icon: it keeps its own data, apart from the Safari tab.
2. It must ask you to sign in (a fresh app). If it opens already signed in to your real team, it's the production app:
   close it and use PitchIQ dev. Sign in on Setup with the dev account and pick its high school team. The Game screen should show the V1.4 call (pitch and aim in words),
   not the college screen.
3. On Roster, for each pitcher, tap **Confirm** on every strike grade (or type your own). On Game, nothing should block
   the start. Then, in the portal on a laptop (the same preview address, signed in with the dev account), the pitcher's arsenal should show those grades as confirmed.
4. Setup, Game day: tap **Get ready for offline**. Every line should be "ok" except the ones you choose to skip (no
   pitch-count rule, no opponent).

## During the game

5. Call a few pitches with the result buttons on screen, and tap the **Where it ended up** grid on some of them. The buttons should
   be easy to hit with a thumb, in both landscape and portrait, and tapping fast should never zoom the page.
   Log a pitch, then tap **Undo**: the pitch and the count go back, with the same call.
6. **He shook it off**: a new call appears. **Undo** right after: the call you shook comes back.
7. **Enter my own pitch**: pick a pitch and an aim, Use this pitch, log it. **Go back to the engine's call** returns to
   the engine.
8. **Pitch around him** on a hitter with first base open: the calls aim off the plate (chase spots).
9. Under **Off today**, tap one pitch's name: it stops being called until you tap it again.
9b. The **spot** picker next to the call (on the iPad Safari shows it as a pop-up list): pick a spot; the engine's pitch is aimed there,
    for that one pitch.
10. **Bring in <the next pitcher>**: the call is now for him.
11. **Why this call** opens the reason and **Hide why** closes it.
12. **No signal**: turn on Airplane mode mid-inning. Close the app completely (swipe it away) and open it again from
    the home screen. The game should be exactly where you left it, and you can keep calling pitches.
13. **Lock the iPad** for a minute mid-inning, then unlock it: the same pitch and count are on screen.

## After the game

14. Still in Airplane mode, tap **End game** (at the top of the Pitch log panel) twice: the game saves and a new one is up. **Sync now** should say there's
    no signal and keep everything.
14b. Ballpark Wi-Fi: connect to a Wi-Fi network with no internet (a phone hotspot with its data off) and tap **Sync now**:
    it should say it couldn't reach the server and keep everything.
15. With a working signal, tap **Sync now** (Setup, Sync with Supabase). Then on a laptop, in the portal (the preview
    address, the dev account): the game
    summary lists each pitcher. Each outing report's innings, pitches, strikes, strikeouts, walks and hits should match
    your own count; the undone pitch is not counted. The "coach's calls and shake-offs" table lists your own pitches,
    with what the engine had, and each shake-off with the pitch he shook (a shake-off followed by your own pitch shows as
    your own pitch only). Outcome tracking shows on each report. If you changed pitchers in the middle of an at-bat,
    the walk or strikeout goes to the pitcher who threw the last pitch (your scorebook may charge it to the first).
15b. **The sync that runs by itself** (what a coach relies on; Safari can pause it when the screen locks):
    - With a signal, call a short game, tap **End game** twice and do **not** tap Sync now. Within a minute or two the
      game should be in the portal.
    - End another game in Airplane mode, lock the iPad, turn Airplane mode off, then unlock it with no new pitch thrown:
      it should sync on its own (the count of changes waiting, under Setup, Sync with Supabase, goes to none).
16. Leave the app closed for a day, then open it from the home screen: the team and the staff are still there (Setup,
    Roster), and so is yesterday's game (the Data tab: the button "With saved games (N)" counts it) (Safari can clear a site's data when the iPad is short on space; the home screen app is safer).

## Not on the iPad

- The watch: Safari has no Web Bluetooth, so the watch works only from Chrome on a laptop or an Android device
  (the watch plan says the same). On the iPad the game works without one.
