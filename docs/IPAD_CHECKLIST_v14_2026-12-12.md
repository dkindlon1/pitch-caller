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

## B. A game can't start without a paid-up team (6 minutes)

7. Look at the screen: **Sign in to start a game**. There is no pitch call anywhere.
8. Sign in as Pinecrest and pick **Seed: Pinecrest Varsity**.
9. If you can get to **Start the game**, tap it. Either way no call may appear. If you tapped it, the screen says the team
   **isn't paid up**.
10. Open Setup (in the menu, ☰, on the Game screen). Under **Sync with Supabase**, tap **Sign out**.
11. Sign in as Lakeview and pick **Seed: Lakeview Varsity**.
12. In Setup, find the line that ends "signed in as …". It names Lakeview's account, as head coach.

## C. Get ready for offline (5 minutes)

13. Open Roster. Lakeview's pitchers are there: Evan Brooks, Caleb Romero and the others.
14. Tap **Evan Brooks**, and **Add to today's staff** if it's there.
15. Do the same for **Caleb Romero**. You need two pitchers for step 27.
16. If either shows a strike grade with a **Confirm** button, tap it.
17. Open Setup and set **Home** or **Away**.
18. Tap **Get ready for offline**.
19. Read the list. These must have a ✓: synced with the team, the team is paid up, the app opens with no signal, pitchers on
    today's staff, and the setup line (level, home or away, strike grades). The others may show !.
20. Write down which one you see: "The iPad **keeps** this app's data" or "**may clear**" it.

## D. A game with no signal (14 minutes)

21. Turn on **Airplane mode**. Check that Wi-Fi is off too.
22. Swipe the app away.
23. Open **PitchIQ staging** again. It opens with no signal.
24. On the Game screen, tap **Start the game**. A call appears: a pitch, and where to aim it.
25. Call five pitches: tap where the pitch went, then the result. The count is right each time, and tapping fast never zooms
    the page.
26. Tap **Undo**. The last pitch and the count go back.
27. Tap **Coach**, then **Pitching change**. The other pitcher's name shows, and the call is for him.
28. Tap **He shook it off** (**Shook it off** when the iPad is upright). A different call appears.
29. Tap where the next pitch went, but not a result. Turn the iPad on its side, or upright. The spot you tapped is still there.
30. Tap a result.
31. Lock the iPad for a minute, then unlock it. Same count, same call.
32. Swipe the app away, and open it again. Same count, same call.
33. Call pitches until the inning ends. Count them on paper from the start, leaving out the one you undid.
34. Open the menu (☰) and tap **End game** twice.
35. In Setup, tap **Sync now**. It says there's no signal and that your work is kept.

## E. The signal comes back (4 minutes)

36. Turn Airplane mode off.
37. Wait two minutes without touching anything. In Setup it says **Nothing waiting to go up**. If not, note it, and tap **Sync now**.
38. On the laptop, open the address with `/login` on the end, and sign in as Lakeview.
39. Open **Seed: Lakeview Varsity**, then **Game Day**, and find today's game under **Played**.
40. Open its report. The pitch count is the number on your paper.

## F. The analytics screens, on the iPad (7 minutes)

41. In Safari on the iPad, open the address with `/login` on the end, and sign in as Lakeview.
42. Open the team, then **Roster**, then **Evan Brooks**, then **Dashboard**.
43. Tap the three windows at the top (this outing, last 5, season). The numbers change; nothing jumps or overlaps.
44. Tap **PitchIQ-called**, then **All**. The numbers change and come back.
45. Scroll down slowly. You should pass the season box, the count grid, Ahead and under pressure, Put-away pitch, Arsenal with
    its movement map, Pitch versions, and Projected (tagged **Estimate**). Nothing is cut off at the side.
46. Under Arsenal, tap one pitch's card. A sheet opens with **Versions** and **Shape over time**.
47. Tap **Close**. You're back at the same place on the page.
48. Open **Dylan Shore**'s dashboard, a pitcher with only a few pitches. It says "not enough yet" instead of percentages.
49. Turn the iPad. The page fits both ways.

## G. The iPhone (8 minutes)

50. In Safari on the iPhone, open the address with `/app/game/` on the end.
51. Add it to the home screen as **PitchIQ staging**, and open it from there.
52. Sign in as Lakeview and pick **Seed: Lakeview Varsity**. The game you called on the iPad is counted under Data.
53. In Setup, tap **Get ready for offline**. The same lines have a ✓ as in step 19.
54. On the Game screen, tap **Start the game**. A call appears.
55. Call three pitches with your thumb. No button is hidden under the bar at the bottom.
56. Open the menu (☰) and tap **End game** twice.
57. In Safari, sign in at `/login` as Lakeview, and open **Evan Brooks**, **Dashboard**. One column, nothing cut off at the side.
58. Tap one pitch's card. The sheet fills the screen, with **Close** at the top.

## H. Leave one game open, for the 3-day limit (1 minute, then 3 minutes three days later)

A game gives calls for 3 days after it starts. After that the team has to be checked again.

59. On the iPad, start a new game, call one pitch, and don't end it. Write down the day and time.

**Three days later, after that time:**

60. Turn on Airplane mode.
61. Open **PitchIQ staging**, and log a result for the pitch on the screen. No new call appears. It says **Calls have stopped
    for this game**.
62. Enter one pitch by hand. It's saved.
63. Turn Airplane mode off.
64. Wait a minute. If the calls haven't come back by themselves, tap **Check the team again**. A call appears.
65. End the game (twice). In Setup, it goes to **Nothing waiting to go up**.

## I. When you're done

66. Delete the **PitchIQ staging** icon from both devices, so nobody calls a real game in it.
67. Tell Claude the numbers of the steps that went wrong, and what you wrote down in step 20.
