# V1.4: what to check on your real iPad in Safari (job H6, Dec 12, 2026)

The automated game (web/tests/v14_game_e2e.js) plays a full 7-inning high school game in Chrome, not in Safari on an
iPad. These are the things only a real iPad can show. About 45 minutes once the site below exists, plus a short look the next day (step 26). Do the steps in
order.

## A. Before you start: a site that uses the dev project, never production

Branch previews on Vercel use pitchiq-prod today (docs/PLAN_portal_2026-11-12.md). The V1.4 changes aren't in
production yet, and test games must never go there.

1. In Supabase, check the pitch-caller project isn't Paused (it pauses after a quiet week). Restore it if it is.
2. In Vercel, for this project, add **Preview** environment variables limited to the branch `feat/v14-app`:
   - `SUPABASE_URL` = `https://fpoiqnswdmyprbyhgukq.supabase.co`
   - `SUPABASE_PUBLISHABLE_KEY` = the dev project's publishable key (Supabase, pitch-caller, Settings, API keys)
   - `SUPABASE_SERVICE_ROLE_KEY` = an empty value, or any placeholder if Vercel won't take an empty one. Otherwise the
     branch inherits the all-previews value, which is production's key. That key can't work against dev, so nothing
     reaches production either way, but this way the preview plainly can't send email. A few server-key features
     (opening a game on another device) won't work on the preview.

   Then redeploy the branch's preview. (Claude didn't do this: Vercel is yours.)
3. If the preview asks for a Vercel login, turn off Vercel Authentication for previews while you test (Vercel,
   Settings, Deployment Protection), and keep that window short: it opens every branch's preview, not only this one
   (they still need a sign-in). Vercel's protection bypass for this branch is an alternative. Turn it back on right
   after step 25: step 26 doesn't need the preview (the app opens from its own copy and syncs straight to Supabase). The home screen app keeps its own cookies and can get
   stuck on that login page.
4. You need an account on the dev project with an active high school team whose name says dev (for example
   "DEV test team"), and at least two pitchers with their pitches and their strike grades left unconfirmed (steps 8 to
   11 check confirming them). Dev has its own accounts, apart from production's. Claude makes the account and the
   team the way the H6 test coach was made (it needs your go, and the email to use). The pitchers can be made by Claude
   too, or added by you on the iPad after step 7 (Roster, **Add a pitcher**). Use a password you don't use for
   production.
5. On the iPad, in Safari, open `<the preview's https address>/app/game/config.json`. It must show
   `fpoiqnswdmyprbyhgukq`. If it shows `csjgwpgqxaywgspxakfs` (production), stop: don't sign in.

## B. Set up the iPad (on Wi-Fi)

6. In Safari, open `<the preview's address>/app/game/` and **add it to the home screen**, renaming it **PitchIQ dev** in
   the Add to Home Screen sheet. If the iPad already has a PitchIQ icon (production), move it out of the way for the
   session: test games must never be called in it. Open **PitchIQ dev**. It should open full screen with no Safari bar.
   From here on use only that icon: it keeps its own data, apart from the Safari tab.
7. A fresh app opens on "Before the first pitch" for two sample pitchers, Starter and Reliever, and Setup, Sync with
   Supabase shows Email and Password boxes. If it shows your real team's pitchers, or a Synced / Offline pill in the top
   bar, it's the wrong app: close it. Don't log a pitch before signing in (a pitch on the sample staff would carry them
   onto the DEV team). Sign in on Setup with the dev account and pick the DEV team. Then Setup, Sync with Supabase must read "DEV test team as head
   coach, signed in as <the dev email>". If it names any other team, stop.
8. On Roster, check both pitchers are there with their pitches. Each should show **Take off today's staff**, which means
   he's already on today's staff: don't tap it. If one shows **Add to today's staff**, tap that. (If you added the
   pitchers yourself, the Game screen may still list the samples Starter and Reliever until your pitchers are on today's
   staff.) On the Game
   screen you'll see "Before the first pitch", listing the strike grades still to confirm. That's expected.
9. On Roster, for each pitcher, tap **Confirm** on every strike grade, or type your own on one of them (the number keys
   should come up, and the page shouldn't stay zoomed in after). On Setup, check **Home** or
   **Away** is right (it starts on Home). The Game screen should now show the V1.4 call: the pitch and the aim in words.
10. Setup, Game day: tap **Get ready for offline**. Each line is marked ✓ or !. Pitch counts and the opponent can stay
    "!" if you skip them. Note how the line about the iPad keeping this app's data comes out ("keeps" or "may clear"): that one depends on
    Safari.
11. Getting ready synced, so on a laptop, in the portal (the same preview address, signed in with the dev account):
    Team, Roster, each pitcher: in the Arsenal table the Confirmed box is ticked on every pitch.

## C. During the game

12. Call a few pitches with the result buttons on screen. On some of them, tap the **Where it ended up** grid first,
    then the result button (the spot goes with the next pitch you log). The
    buttons should be easy to hit with a thumb, in landscape and portrait, and tapping fast should never zoom the page.
    Log a pitch, then tap **Undo**: the pitch and the count go back, with the same call.
13. **He shook it off**: a new call appears. **Undo** right after: the call you shook comes back.
14. **Enter my own pitch**: pick a pitch and an aim, **Use this pitch**, and log it. On a later pitch, enter your own
    pitch again, then tap **Go back to the engine's call** before logging: the engine's call is back.
15. **Pitch around him** on a hitter with first base open: the calls aim off the plate (chase spots).
16. Under **Off today**, tap one pitch's name: it isn't called until you tap it again.
17. The **spot** picker next to the call (on the iPad, Safari shows it as a pop-up list): pick a spot. The engine's pitch
    is aimed there, for that one pitch.
18. **Why this call** opens the reason and **Hide why** closes it.
19. **Bring in <the next pitcher>**: the call is now for him.
20. **No signal**: turn on Airplane mode mid-inning. Close the app completely (swipe it away) and open **PitchIQ dev**
    again. The game should be exactly where you left it, and you can keep calling pitches.
21. **Lock the iPad** for a minute mid-inning, then unlock it: the same pitch and count are on screen.

## D. After the game

22. Still in Airplane mode, tap **End game** (at the top of the Pitch log panel) twice: the game saves and a new one is
    up. **Sync now** (Setup, Sync with Supabase) should say there's no signal and keep everything.
23. Ballpark Wi-Fi: join a Wi-Fi network with no internet (a phone hotspot with its data off) and tap **Sync now**: it
    should say it couldn't reach the server and keep everything.
24. With a working signal, tap **Sync now**. Then on the laptop, in the portal (preview address, dev account), open
    Game Day, Played, Reports:
    - The game summary lists each pitcher.
    - Each outing report's innings, pitches, strikes, strikeouts, walks and hits match your own count. The undone pitch
      isn't counted.
    - The **Overrides and style** section (staff only) lists your own pitches with **The engine had**, and each
      shake-off with **Shaken off**. A shake-off followed by your own pitch shows as your own pitch only.
    - Outcome tracking shows on each report.
    - If you changed pitchers in the middle of an at-bat, the walk or strikeout goes to the pitcher who threw the last
      pitch (your scorebook may charge it to the first).
25. **The sync that runs by itself** (a coach relies on it; Safari can pause it when the screen locks):
    - With a signal, call a short game, tap **End game** twice and do **not** tap Sync now. Within a minute or two the
      game should be in the portal.
    - End another game in Airplane mode, lock the iPad, turn Airplane mode off, then unlock it with no new pitch thrown.
      It should sync on its own: Setup, Sync with Supabase goes to "Nothing waiting to go up".
25b. Turn Vercel Authentication for previews back on now, if you turned it off in step 3.
26. The next day (the app closed overnight), open **PitchIQ dev**. The team and the staff are still there (Setup, Roster),
    and so are the games (the Data tab's button "With saved games (N)" counts them). Safari can clear a site's data when
    the iPad is short on space; the home screen app is safer.

## E. Not on the iPad

- The watch: Safari has no Web Bluetooth, so the watch works only from Chrome on a laptop or an Android device (the
  watch plan says the same). On the iPad the game works without one.

## F. When you're done

27. Delete the **PitchIQ dev** icon (press and hold, Remove App, Delete). Put the production icon back. A dev icon left on
    the iPad could be opened by mistake on a game day.
28. In Vercel, remove the `feat/v14-app` Preview variables (and check Vercel Authentication for previews is back on).
29. Tell Claude when the dev account can be removed.
