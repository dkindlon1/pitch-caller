# Your iPad and iPhone check, on staging

For Drew. Rewritten December 23, 2026 for the Firebase staging site. About 50 minutes, plus 3 minutes three days later.
Do the steps in order. Write down the number of any step that doesn't do what it says, and keep going.

**You need:** the iPad and the iPhone (Safari), Wi-Fi, a laptop, and the demo password. The password is in
`C:\dev\pc-v14\v14\seed\.local\online_pass` on this PC. The teams are made up, so nothing here can hurt a real one.

| | Sign in as |
|---|---|
| Lakeview, a paid-up high school team | `seed-lv-head@example.test` |
| Pinecrest, a team whose payment lapsed | `seed-pc-head@example.test` |

**The address:** `https://pitchiq--pitchiq-staging.us-east4.hosted.app`

**Can't be checked here yet,** because staging's Stripe, email and Supabase server keys are placeholders: paying, any email,
sign-up, and opening a game on a second device.

## A. The right site (3 minutes)

1. On the iPad, in Safari, open the address with `/app/game/config.json` on the end. It must show `fpoiqnswdmyprbyhgukq`.
   **If it shows `csjgwpgqxaywgspxakfs`, stop. That's the real database.**
2. Open the address with `/app/game/` on the end. PitchIQ's game app opens.
3. Tap Share, then **Add to Home Screen**. Name it **PitchIQ staging**.
4. If the iPad has another PitchIQ icon, move it to another page, so you can't mix them up.
5. Close Safari.
6. Open **PitchIQ staging** from the home screen. It fills the screen, with no Safari bar.

## B. Signing in (2 minutes)

7. Look at the screen: **Sign in to start a game**. There is no pitch call anywhere.
8. Sign in as Lakeview and pick **Seed: Lakeview Varsity**.
9. Tap **Setup** at the top, and find the line that ends "signed in as …". It names Lakeview's account, as head coach.

## C. Get ready for offline (5 minutes)

10. Open Roster. Lakeview's pitchers are there: Evan Brooks, Caleb Romero and the others.
11. Tap **Evan Brooks**, and **Add to today's staff** if it's there.
12. Do the same for **Caleb Romero**. You need two pitchers for the pitching change.
13. If either shows a strike grade with a **Confirm** button, tap it.
14. Open Setup and set **Home** or **Away**.
15. Tap **Get ready for offline**.
16. Read the list. These must have a ✓: synced with the team, the team is paid up, the app opens with no signal, pitchers on
    today's staff, and the setup line (level, home or away, strike grades). The others may show !.
17. Write down which one you see: "The iPad **keeps** this app's data" or "**may clear**" it.

## D. A game with no signal (14 minutes)

18. Turn on **Airplane mode**. Check that Wi-Fi is off too.
19. Swipe the app away.
20. Open **PitchIQ staging** again. It opens with no signal.
21. On the Game screen, tap **Start the game**. A call appears: a pitch, and where to aim it.
22. Call five pitches: tap where the pitch went, then the result. The count is right each time, and tapping fast never zooms
    the page.
23. Tap **Undo**. The last pitch and the count go back.
24. Tap **Coach**, then **Pitching change**. The other pitcher's name shows, and the call is for him.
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
42. Scroll down slowly. You should pass the season box, the count grid, Ahead and under pressure, Put-away pitch, Arsenal with
    its movement map, Pitch versions, and Projected (tagged **Estimate**). Nothing is cut off at the side.
43. Under Arsenal, tap one pitch's card. A sheet opens with **Versions** and **Shape over time**.
44. Tap **Close**. You're back at the same place on the page.
45. Open **Dylan Shore**'s dashboard, a pitcher with only a few pitches. It says "not enough yet" instead of percentages.
46. Turn the iPad. The page fits both ways.

## G. The iPhone (8 minutes)

47. In Safari on the iPhone, open the address with `/app/game/` on the end.
48. Add it to the home screen as **PitchIQ staging**, and open it from there.
49. Sign in as Lakeview and pick **Seed: Lakeview Varsity**. The game you called on the iPad is counted under Data.
50. In Setup, tap **Get ready for offline**. The same lines have a ✓ as on the iPad.
51. On the Game screen, tap **Start the game**. A call appears.
52. Call three pitches with your thumb. No button is hidden under the bar at the bottom.
53. Open the menu (☰) and tap **End game** twice.
54. In Safari, sign in at `/login` as Lakeview, and open **Evan Brooks**, **Dashboard**. One column, nothing cut off at the side.
55. Tap one pitch's card. The sheet fills the screen, with **Close** at the top.

## H. A team that isn't paid up can't start a game (3 minutes, on the iPhone)

56. In Setup, check it says **Nothing waiting to go up**.
57. Tap **Back up and start this iPad fresh** twice. (It says iPad on the iPhone too.) The app empties itself and opens again.
58. Sign in as Pinecrest and pick **Seed: Pinecrest Varsity**.
59. On the Game screen, tap **Start the game** if it's there. No call may appear. If you tapped it, the screen says the team
   **isn't paid up**.

## I. Leave one game open, for the 3-day limit (1 minute, then 3 minutes three days later)

A game gives calls for 3 days after it starts. After that the team has to be checked again.

60. On the iPad, start a new game, call one pitch, and don't end it. Write down the day and time.

**Three days later, after that time:**

61. Turn on Airplane mode.
62. Open **PitchIQ staging**, and log a result for the pitch on the screen. No new call appears. It says **Calls have stopped
    for this game**.
63. Enter one pitch by hand. It's saved.
64. Turn Airplane mode off.
65. Wait a minute. If the calls haven't come back by themselves, tap **Check the team again**. A call appears.
66. End the game (twice). In Setup, it goes to **Nothing waiting to go up**.

## J. When you're done

67. Delete the **PitchIQ staging** icon from both devices, so nobody calls a real game in it.
68. Tell Claude the numbers of the steps that went wrong, and whether step 17 said "keeps" or "may clear".
