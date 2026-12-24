# Your iPad and iPhone check, on staging

For Drew. Rewritten December 23, 2026 for the Firebase staging site, and updated December 24 after your first try on the iPad and the second round of fixes.
About 60 minutes, plus 3 minutes three days later.
Claude walked through it in a desktop browser at iPad and iPhone sizes, on a copy of the demo teams; only you can check the
real devices. Do the steps in order. Write down the number of any step that doesn't do what it says, and keep going.

**You need:** the iPad and the iPhone (Safari), Wi-Fi, a laptop, and the demo password. The password is in
`C:\dev\pc-v14\v14\seed\.local\online_pass` on this PC. The teams are made up, so nothing here can hurt a real one.

**Sign in as** `seed-lv-pitch@example.test`, the pitching coach of Seed: Lakeview Varsity, a paid-up high school team. The steps
call this account Lakeview.

**The address:** `https://pitchiq--pitchiq-staging.us-east4.hosted.app`

**Keys on staging:** Stripe's test keys and the Supabase keys are real. The email key is still a placeholder, so PitchIQ can't
send any email from there (invites, receipts); an invite's link still shows on the page. A team that isn't paid up can't be
checked with the demo teams, because every one is paid. The automatic tests cover it.

## A. The right site (3 minutes)

1. On the iPad, in Safari, open the address with `/app/game/config.json` on the end. It must show `fpoiqnswdmyprbyhgukq`.
   **If it shows `csjgwpgqxaywgspxakfs`, stop. That's the real database.**
2. Open the address with `/app/game/` on the end. PitchIQ's game app opens.
3. Delete any **PitchIQ staging** icon from before December 24: an old icon keeps its old settings. **First** open it and check
   that Setup says **Nothing waiting to go up**, because deleting an icon deletes what it holds. Then tap Share, then
   **Add to Home Screen**, and name it **PitchIQ staging**.
4. If the iPad has another PitchIQ icon, move it to another page, so you can't mix them up.
5. Close Safari.
6. Open **PitchIQ staging** from the home screen. It fills the screen, with no Safari bar.

## B. Signing in (2 minutes)

7. Look at the screen: **Sign in to start a game**. There is no pitch call anywhere.
8. Sign in as Lakeview. Your team comes first, and **Start a team** is only a small link under it. Tap **Seed: Lakeview
   Varsity** once. The screen says **Getting Seed: Lakeview Varsity…** and nothing else can be tapped until it's done.
9. Tap **Setup** at the top, and find the line that ends "signed in as …". It names Lakeview's account, as pitching coach.

## C. Get ready for offline (5 minutes)

10. Open Roster. Lakeview's pitchers are there: Evan Brooks, Caleb Romero and the others.
11. Tap **Evan Brooks**. If he has a **Confirm the suggested grades** button, tap it.
12. Open **Game**. Under **Who's pitching?** is the whole roster by number and name, and nobody is chosen.
13. Tap **Evan Brooks**. He's the one marked.
14. Open Setup and set **Home** or **Away**.
15. Tap **Get ready for offline**.
16. Read the list. These must have a ✓: synced with the team, the team is paid up, the app opens with no signal, pitchers on
    today's staff, and the setup line (level, home or away, strike grades). The others may show !.
17. Write down which one you see: "The iPad **keeps** this app's data" or "**may clear**" it.

## D. A game with no signal (14 minutes)

18. Turn on **Airplane mode**. Check that Wi-Fi is off too.
19. Swipe the app away.
20. Open **PitchIQ staging** again. It opens with no signal.
21. On the Game screen, tap **Start the game**. Evan Brooks starts. A call appears: a pitch, and where to aim it.
22. Call five pitches: tap where the pitch went, then the result. The five result buttons are big, each its own color. After
    each tap the **last pitch and its result** show at the top beside the count, and the score is there too. The count is right
    each time, and tapping fast never zooms the page. Turn the iPad: nothing is cut off either way.
23. Tap **Undo**. The last pitch and the count go back.
24. Tap **Coach**, then **Pitching change**, then **Caleb Romero**. If it asks for his strike grades, confirm them right there and
    tap **Bring in Caleb Romero**. His name shows at the top, and the call is for him.
25. Tap **He shook it off** (**Shook it off** when the iPad is upright). A different call appears.
26. Tap where the next pitch went, but not a result. Turn the iPad on its side, or upright. The spot you tapped is still there.
27. Tap a result.
28. Lock the iPad for a minute, then unlock it. Same count, same call.
29. Swipe the app away, and open it again. Same count, same call.
30. Call pitches until the inning ends. Count them on paper from the start, leaving out the one you undid.
31. Open the menu (☰) and tap **End game** twice.
32. In Setup, tap **Sync now**. It says there's no signal and that your work is kept.

## E. The signal comes back (4 minutes)

33. Turn Airplane mode off.
34. Wait two minutes without touching anything. In Setup it says **Nothing waiting to go up**. If not, note it, and tap **Sync now**.
35. On the laptop, open the address with `/login` on the end, and sign in as Lakeview.
36. Open **Seed: Lakeview Varsity**, then **Game Day**, and find today's game under **Played**.
37. Open its report. The pitch count is the number on your paper.

## F. The analytics screens, on the iPad (7 minutes)

38. In Safari on the iPad, open the address with `/login` on the end, and sign in as Lakeview.
39. Open the team, then **Roster**, then **Evan Brooks**, then **Dashboard**.
40. Tap the three windows at the top (this outing, last 5, season). The numbers change; nothing jumps or overlaps.
41. Tap **PitchIQ-called**, then **All**. The numbers change and come back.
42. Scroll down slowly. You should pass the season box, Ahead and under pressure, Put-away pitch, Arsenal with its movement
    map, Where he loses at-bats, Projected (tagged **Estimate**), Pitch versions and Shapes in words. Nothing is cut off at
    the side.
43. Under Arsenal, tap one pitch's card. A sheet opens with **Versions** and **Shape over time**.
44. Tap **Close**. You're back at the same place on the page.
45. Open **Dylan Shore**'s dashboard, a pitcher with only a few pitches. It says "not enough yet" instead of percentages.
46. Turn the iPad. The page fits both ways.

## G. One app, two icons (10 minutes, iPad)

Only a real iPad can show these. Leave Airplane mode off until a step says so.

47. In Safari, open the address with `/login` on the end. There's no gray bar at the top, only the PitchIQ mark. Tap the password
    box so the keyboard opens: still no empty gray strip.
48. Tap the PitchIQ mark. The home page opens. Go back and sign in as Lakeview.
49. Tap Share, **Add to Home Screen**, and name it **PitchIQ team**. Close Safari and open **PitchIQ team**. It fills the screen.
    It may ask you to sign in once more: each icon keeps its own sign-in.
50. Open the team, then tap **Game app**. It opens in the same full screen: no panel, no X, no Safari bar. It's **already signed
    in** as Lakeview, on that team, at **Who's pitching?** You typed no second password.
51. Tap **Team page** at the top. You're back on the team's page, still full screen.
52. Tap **Game app** again, tap a pitcher and start a game. Call one pitch.
53. Open the menu (☰) and tap **Team page** once. The game stays, and it says to tap again. Tap it again: the team's page opens.
54. Tap **Game app**. The game is there, with the same count.
55. End it (menu, **End game** twice). In Setup, wait for **Nothing waiting to go up**.
56. Turn on Airplane mode, swipe **PitchIQ team** away, and open it again. The game app opens by itself.
57. Turn Airplane mode off. Open **PitchIQ staging**, open the menu or the top bar, and tap **Team page**. It stays full screen too.
    On the team page, tap **Sign out**. It says the game app is **still signed in**, and as whom. In the game app, open Setup and
    tap **Sign out**: it says whether the team pages are still signed in.
    Then delete **PitchIQ team** and use one icon: a game on one icon isn't on the other until it has synced.

## H. The iPhone (8 minutes)

58. In Safari on the iPhone, open the address with `/app/game/` on the end.
59. Add it to the home screen as **PitchIQ staging**, and open it from there.
60. Sign in as Lakeview and pick **Seed: Lakeview Varsity**.
61. Turn on Airplane mode, before anything else. On the Game screen, tap a pitcher, then **Start the game**. No call appears: it says the app
   **needs a signal once to start**.
62. Turn Airplane mode off, and wait until the phone has a signal.
63. In Setup, tap **Get ready for offline**. The same lines have a ✓ as on the iPad.
64. On the Game screen, tap **Start the game**. A call appears, and the pitcher's name is at the top.
65. Call three pitches with your thumb. No button is hidden under the bar at the bottom.
66. Open the menu (☰) and tap **End game** twice.
67. In Safari, sign in at `/login` as Lakeview, and open **Evan Brooks**, **Dashboard**. One column, nothing cut off at the side.
68. Tap one pitch's card. The sheet fills the screen, with **Close** at the top.

## I. Leave one game open, for the 3-day limit (1 minute, then 3 minutes three days later)

A game gives calls for 3 days after it starts. After that the team has to be checked again.

69. On the iPad, start a new game, call one pitch, and don't end it. Write down the day and time.

**Three days later, after that time:**

70. Turn on Airplane mode.
71. Open **PitchIQ staging**, and log a result for the pitch on the screen. No new call appears. It says **Calls have stopped
    for this game**.
72. Enter one pitch by hand. It's saved.
73. Turn Airplane mode off.
74. Wait a minute. If the calls haven't come back by themselves, tap **Check the team again**. A call appears.
75. End the game (twice). In Setup, it goes to **Nothing waiting to go up**.

## J. When you're done

76. Delete the **PitchIQ staging** icon from both devices, so nobody calls a real game in it.
77. Tell Claude the numbers of the steps that went wrong, and whether step 17 said "keeps" or "may clear".
