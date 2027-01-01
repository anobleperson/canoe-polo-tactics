# Canoe Polo Tactics Board — Requirements

## Overview

A self-contained website for demonstrating canoe polo tactics to a team, similar in spirit to the iOS app "Coach Tactic Board: Soccer". It runs entirely in the browser with no backend, and is hosted for free on GitHub Pages.

## Goals

- Quickly set up and explain tactical positions on a canoe polo pitch.
- Work well on desktop (mouse) and touch devices (tablet/phone).
- Need no server, account or install. Open the URL and use it.

## Priority 1 — Tactics Board

### Pitch
- Draw a canoe polo pitch with the standard markings (boundaries, halfway line, goal areas/6 m lines, goals).
- Two display modes:
  - **Full court**: the whole pitch.
  - **Half court**: one fixed attacking half with a single goal, zoomed in. It is turned so the goal is at the top, which fills a landscape screen.
- Boats, players and ball scale to match the selected mode (bigger in half court).

### Pieces
- **Two teams of 5 players**, shown as top-down silhouette canoe polo boats, each team in its own colour.
- Each boat shows a **player number (1–5)**.
- **One ball** (water polo style), separate from the players. Up to **four balls** can be on the board, for drills that use more than one. They all look the same.
- Pieces can be:
  - **Moved** by dragging.
  - **Rotated** (boats only) to show which way they face.

### Reset Board
- A **Reset** button puts the board back to the starting state, like a match start-up:
  - Each team's 5 boats lined up along its own end of the pitch (one team on the left, one on the right), facing towards the centre.
  - The ball in the middle of the pitch.
- In half-court mode, reset uses the same layout scaled to fit: one team along the goal line, the other along the halfway line, and the ball midway between them.
- Reset clears all drawn lines.
- Ask for confirmation before resetting if the board has been changed, so a stray tap doesn't wipe a setup.
- The app opens in this starting state.

### Starting Positions
- A **Set up** button, last in the toolbar, opens a row under the toolbar with a menu for each team: Defence 1-3-1, Defence 2 & 2, Defence Chasing 3 and Attack 1-2-2. They are starting positions, not set plays: nothing moves on from them.
- Choosing one moves only that team's five boats. The other team, the ball and any lines stay as they are.
- Full court: each team defends its own goal (team A the left, team B the right) and attacks the other. Half court: both use the goal that shows.
- A menu shows the position its team is in. It goes back to "Starting position" once a boat is moved, so the same one can be chosen again.
- There is no confirmation. **Undo** names the team it will move back and steps back through the choices. It is off once that team's boats have been moved by hand, so it never loses that work.
- Works in animate mode, where it counts as moving the pieces: the frame still has to be added or updated. Off during playback.
- Distances are in metres from the goal line, so they match the pitch. Sources: 1-3-1 and Attack 1-2-2 from the *Canoe Polo Level 2* manual (Figs 4.2 and 4.4); 2 & 2 and Chasing 3 from the *Polo Handbook* (British Canoeing Awarding Body); some placings in 1-3-1 and 2 & 2 from coaching practice. Player numbers are our own order.
- The keeper is within 1 m of the centre of the goal line, facing out (ICF 2025 rules, Article 10.10.1).

### Number of Balls
- A **Balls** menu in the Set up row sets how many balls are on the board: 1 (the default) to 4. It has a written label, and the new number is announced to screen readers (WCAG 2.2, 3.3.2 and 4.1.3).
- A new ball is placed beside where the first ball starts, 1.5 m from the last one, so balls never start on top of each other. From there it is dragged like the first ball.
- A lower number takes away the ball added last. Choosing the higher number again puts it back where it was. The first ball is never removed.
- **Reset** goes back to one ball. Switching court keeps the balls. **Undo** in the Set up row is for the teams only.
- Works in animate mode, where it counts as moving the pieces: the frame still has to be added or updated. Off during playback.

### Set Up Row
- The row is called Set up because it holds everything for setting up the board: the starting positions and the number of balls (WCAG 2.2, 2.4.6 Headings and Labels).
- The order is the same at every screen size, on screen and for the keyboard: White team, Red team, Undo, Balls (WCAG 2.2, 2.4.3 Focus Order). Undo is beside the team menus it undoes.
- On an upright phone the two team menus are stacked as a pair and lined up, with Undo and Balls in a second column. Undo is only as wide as its words there, so the column fits.

### Short Screens
- A short screen is one up to 500 pixels high, such as a phone held sideways. There the title is hidden from sight (screen readers still read it) and the toolbar's buttons sit closer together, so the toolbar fits on one line.
- Where a short screen is also at least 600 pixels wide, the Set up and animate controls go in one column beside the pitch, not in rows above and below it, so the pitch keeps the full height. Set up is on top. The animate controls are under it, and the column scrolls when it is too long, so every control can be reached with Set up open or closed.
- In that column the animate controls run in the order they are used most: step and Play, the frame status, Add and Update, Delete and the two timing menus, Clear, the frame chips, then Done. Animate in the toolbar also leaves animate mode, so Done at the end is not the only way out.
- The order is changed in the page itself, not only in how it looks, so the keyboard and screen readers follow the same order as the screen: the toolbar, the column from top to bottom, then the pitch (WCAG 2.2, 2.4.3 Focus Order and 1.3.2 Meaningful Sequence). Turning the device puts the usual order back and keeps the focus where it was.
- Every other screen keeps the usual layout and order.

### Lines / Annotations
- Draw **temporary freehand lines** to show the direction of travel for players or the ball. Keep it simple: no straight-line, arrow-style or colour options.
- Each line automatically ends in an arrowhead to show direction.
- A **Clear all lines** button removes every line. Lines are also cleared on reset and when switching court.
- Lines are for live explaining only. They are **never saved** in setups or animations.

### Save / Load
- Save the current board setup (piece positions, rotations, number of balls, court mode) under a name.
- Load a saved setup later.
- Delete saved setups.
- Saves are kept on the device (IndexedDB, with a localStorage copy).
- **Export / import** as a JSON file, to back up or share with teammates and other devices: **Export** on a single saved setup or animation, or **Export all** for everything in one file. **Import** merges a file's saves in. On iPad/iPhone, export opens the share sheet, because home-screen apps can't download files.

### Share Links
- **Share** next to **Save** shares the current board (or the current animation, in animate mode) without saving it first.
- **Share** on a saved setup or animation creates a URL containing it (packed and compressed after `#share=`, so no server is needed and it works offline). Positions are kept to 10 cm and angles to 1°.
- Touch devices use the share sheet; elsewhere the link is copied to the clipboard.
- Opening a share link goes straight to a **viewer**, with no dialog and no main toolbar: the pitch and one slim bar with the name, **Save**, **Edit** and **Close**. Name clashes are saved as "Name (2)".
- For an animation the bar also has **Play / Pause / Replay** and a draggable progress bar. It starts by itself after 2 seconds on the first frame, unless the viewer presses Play, drags the bar, or leaves first. If the device has Reduce Motion turned on (`prefers-reduced-motion: reduce`), it waits on the first frame until the viewer presses Play. Speed is as set by the sender.
- The board is announced to screen readers as an image, with the name of the play.
- Pinch to zoom works in the viewer, because boat numbers are very small on a phone. It stays off in the editor, where two fingers rotate a boat.
- Pieces can't be moved while viewing. **Close** restores the board underneath. **Edit** opens the item in the full app, asking first only if that would lose unsaved work.
- Links can also be pasted into **Save / Load → Paste a shared link**, which is how a link gets into an iOS home-screen app (iOS opens links in Safari).
- Lines are not included, since they are never saved.
- A board or frame with one ball is packed exactly as it was before there could be more, so links made before then open unchanged. Further balls are added after the first, frame by frame. A copy of the app from before then opens a link that has more balls and shows the first ball only.

### Touch Support (nice to have)
- Multi-touch gestures:
  - Two-finger rotate on a boat.
  - Move more than one piece at once (one finger per piece).

## Priority 2 — Animation

- Enter **animate mode** from the current board state.
- **Add frame**: capture the current positions as a keyframe.
- Move pieces, add another frame, and repeat.
- **Playback**: animate pieces between frames in order, at a steady speed, so they flow through each frame without slowing down.
- After playback, the user can **continue adding frames** from the last frame.
- **Save** an animation and **load** it later for playback.

### Behaviour details
- Entering animate mode makes the current board **frame 1** automatically.
- **Next frame** animates the move to the next frame. **Previous frame** jumps straight back.
- **Play** from the last frame starts again at frame 1. Space bar toggles play/pause.
- The status shows the current frame, and warns when pieces have been moved but not added as a frame.
- While animating, court size and Reset are locked. Lines can still be drawn.
- Leaving animate mode asks for confirmation if there are unsaved frames.
- Saved animations can be loaded from the board (this enters animate mode) or from within animate mode.
- Each frame keeps its own balls, so frames can have different numbers of balls. Between two frames the balls of the earlier frame are shown: a ball that is new in the later frame appears when playback reaches that frame, and a ball that is not in the later frame stays still until then.

### Frame controls
- Add frame (inserted after the current frame), update frame, delete frame, play/pause, step forward/back, clear animation.
- A strip of numbered frame chips: tap one to jump to that frame and edit it.
- **Frame timing**: one configurable duration that applies to every frame transition (no per-frame durations).
- **Optional pause**: a per-animation pause at each frame (none by default, or 0.5, 1 or 2 s). It isn't used at the start or after the last frame. It's saved with the animation and included in share links.

## Non-Functional Requirements

- **Contrast**: boats, ball and lines have at least 3:1 contrast against the pitch, and player numbers 4.5:1 against their boat (WCAG 2.2 AA).
- **Self-contained**: static HTML/CSS/JS with no server-side code. Works when served from GitHub Pages.
- **Hosting**: deploy via GitHub Pages from this repository.
- **Primary device**: tablet (iPad, landscape) connected to a TV. Design touch-first with large, clear controls and a pitch that fills the screen.
- **Also supported**: laptop/desktop with keyboard and mouse. Phone should work, but it is not the focus.
- **Narrow screens**: down to 320 px wide, nothing is cut off or pushed off the screen. Rows of buttons wrap, and saved names show in full (WCAG 2.2, 1.4.10 Reflow).
- **Persistence**: saves are stored in IndexedDB (written to disk before a save completes), with a copy in localStorage. On startup the newer copy is used, so losing either one doesn't lose saves. JSON file export/import for backups.
- **Offline**: once opened online, the app works with no connection, including from an iPhone/iPad home-screen icon. Updates download automatically next time it's online, and a "new version is ready" notice offers a reload.

## Decisions Log

| Topic | Decision |
|---|---|
| Team size | 5 per team, no subs bench |
| Storage | IndexedDB + localStorage copy, JSON export/import (single item or all) |
| Lines | Freehand only, with "clear all" |
| Boat labels | Numbers 1–5 |
| Lines persistence | Never saved (setups or animations) |
| Half court | One fixed attacking half |
| Frame editing | Full editing (jump, insert, update, delete). One global frame duration |
| Reset | Boats lined up at each end facing in, ball centre; confirm before reset |
| Starting positions | One menu per team; moves that team only; Undo instead of a confirmation |
| Set up row | Named for what it holds (positions and balls); its button is last in the toolbar; same order at every size |
| Number of balls | 1 to 4, all the same; a menu in the Set up row; each frame keeps its own balls; one-ball saves and links are unchanged |
| Short screens | Up to 500 px high: no title, tighter toolbar; also 600 px wide or more: controls in one column beside the pitch, in the same order for screen, keyboard and screen reader |
| Offline | Service worker caches all app files; installable to home screen |
| Sharing | URL with the data in the #fragment; opens in a simple viewer that autoplays after 2 s (waits for Play with Reduce Motion on) |
| Main device | Tablet to TV, touch-first; mouse/keyboard also supported |
