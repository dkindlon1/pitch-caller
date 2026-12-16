# Game screen redesign: Drew's decisions (Dec 13–14, 2026)

The three `.dc.html` files here are the approved mockups from Drew's design canvas "PitchIQ game screen layouts"
(https://claude.ai/artifact/6MbYM4RoA8EtWWdamgq9rK). They are plain HTML with inline styles: open one in a browser
(Playwright is fine) to see it. They are references for the build, not app code. The game data in them (names,
score, pitches) is example data.

- `A_landscape.dc.html`: layout A, landscape, 1180 × 820.
- `C_portrait.dc.html`: layout C, portrait, 820 × 1180.
- `A_coach_tray_open.dc.html`: the Coach tray, which slides over layout A (layout A sits dimmed behind it on the canvas).

## What Drew decided
1. **The interface was too complicated. It has to be easy and fast** (Dec 13). Every control stays reachable and easy to
   get to, but the screen is ordered by how often each one is used (Drew agreed to this order):
   - **Every pitch, always on screen, biggest, never moves:** the call, Send to watch, the five result buttons (Ball,
     Called strike, Swinging strike, Foul, In play), the game strip.
   - **A few times an inning, one tap:** Undo, He shook it off, My own pitch, Hit by pitch.
   - **A few times a game, in the Coach tray:** spot (zone, corners, chase), pitch around, off today, the three hitter
     reads, pitching change, pinch hitter. "Why this call" is a small button on the call card.
   - **Rare, in the menu:** lineup edits, watch pairing, settings, end game.
2. **Small text, dense, no wasted space** (Dec 14): "make the wording smaller, I don't need it that big, we can fill
   more stuff in"; "too much blank space". Space goes to the things that matter most, made bigger, not to extra clutter.
   Every button stays at least 44 px.
3. **Landscape uses layout A; portrait uses layout C; the app switches when the iPad rotates** (Dec 14). Layout B on the
   canvas is not used.
4. **Where the pitch went is tapped on most pitches** (Dec 14), so the zone is part of the normal flow and big:
   - The order is zone first, then the result (Drew, Dec 16, GS2; it replaces "before or after the result"). The steps
     are numbered on screen: "1 Where it went" on the zone, "2 Result" on the result buttons, and the zone's hint says
     "Tap where it went, then the result." It saves with the result; skipping it never blocks anything. A zone tap
     after Ball or Called strike goes with the next pitch, as built; a wrong one is fixed from the Pitch log's Fix.
   - Outside the 3 × 3 counts as chase.
   - A normal pitch: Send → zone → result. Three taps, or two if the zone is skipped.
5. **Panels Drew approved ("they look good"):** This at-bat (each pitch: number, pitch, aim, result), This inning
   (earlier hitters and how each at-bat ended), Earlier today (this hitter's earlier at-bats), Signs (each pitch with
   its sign number), Due up (next two hitters and the side they bat from). They show only data the app already has.

## Earlier rules that still apply
- The coach accepts every call before it goes to the watch: Send to watch stays its own tap (Nov 15).
- The reason line, runner-up, walk option, close calls, setup label and notes sit behind "Why this call", never on
  the main screen (Dec 11, and his Nov 18 rule that reasoning is never prominent).
- No velo, strike-rate or confidence readings shown as live tiles (Nov 17).
- Same Floodlight colors and fonts as the app today.
- Every behavior built and tested in H4, R1a and H5 stays exactly as it is. This is a layout change only.
