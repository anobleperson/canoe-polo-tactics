# Implementation Plan

Requirements: [requirements.md](requirements.md)

## How to use this plan

- Work through the steps in order. Each step should leave the app working.
- When a step is done, tick it (`[x]`) and commit the code and this file together.
- If a step is half done, add a short note under it saying what's left.
- To resume after an interruption, read this file, run `git log --oneline`, and continue from the first unticked step.

## Technical approach

- **No build step**: plain HTML, CSS and JavaScript (ES modules), served as static files so GitHub Pages can host it directly.
- **Rendering**: SVG. It scales cleanly to any screen or TV, and each piece is a DOM element that's easy to hit-test and transform.
- **Input**: Pointer Events (one code path for mouse, pen and touch; each finger has a `pointerId`, which supports multi-touch).
- **Coordinates**: everything is stored in pitch metres (35 × 23 m). The view maps metres to screen space, so full/half court is just a different view box with the same data.
- **State**: one plain JS object (`{ court, pieces: [{id, team, number, x, y, angle}], ball: {x, y} }`, plus `extraBalls: [{x, y}]` when there is more than one ball). It serialises straight to JSON for saving, export and animation frames.
- **Local testing**: `python3 tools/serve.py` from the repo root (a no-cache static server; ES modules do not load over `file://`).

### Planned file layout

```
index.html        app shell and toolbar
css/style.css
js/main.js        startup, wiring
js/state.js       board state, starting layout, (de)serialise
js/pitch.js       pitch drawing, full/half views
js/pieces.js      boat and ball rendering
js/input.js       drag, rotate, multi-touch
js/lines.js       freehand drawing layer
js/storage.js     localStorage save/load, JSON export/import
js/animation.js   frames, playback, interpolation
```

## Phase 1 — Tactics board

- [x] **1. Skeleton**: `index.html`, CSS and `main.js` with a full-screen SVG and an empty toolbar. Runs locally.
- [x] **2. Pitch**: draw the full-court pitch to scale (boundary, halfway line, 6 m lines, goals). Fits the screen in landscape and stays responsive.
- [x] **3. Pieces and starting state**: boat silhouette with a number, two team colours, ball. Render the starting layout from state.
- [x] **4. Drag to move**: move boats and the ball with mouse or one finger. Keep them within the pitch area.
- [x] **5. Rotate boats**: a rotate handle on the selected boat (works with mouse), plus mouse wheel or keyboard shortcut.
- [x] **6. Reset**: Reset button with confirmation if the board has changed. Clears lines.
- [x] **7. Half court**: toggle between full and half court. Pieces scale with the view. Reset layout for half court.
- [x] **8. Freehand lines**: draw mode toggle, freehand drawing, "Clear all lines". Lines are not part of saved state.
- [x] **9. Save/load setups**: named saves in localStorage, a list to load or delete.
- [x] **10. Export/import**: download and upload JSON files containing setups and animations.
- [x] **11. Touch-first polish**: large toolbar buttons, landscape iPad layout, no accidental page scroll/zoom, test on TV mirroring.
  - Done: 44px buttons, larger rotate-handle hit area, Safari zoom/long-press blocked, view auto-rotates to match screen shape (portrait phones get a rotated full court), D/C keyboard shortcuts, favicon.
  - Still to do: testing on a real iPad mirrored to a TV needs the deployed site (step 21).

## Phase 2 — Multi-touch (nice to have)

- [x] **12. Multi-piece drag**: each finger moves its own piece at the same time.
- [x] **13. Two-finger rotate**: rotate a boat with a two-finger twist.
  - Hold a boat with one finger and put a second finger on the same boat or on open water, then twist. Tested with synthetic touch events; still needs checking on a real iPad.

## Phase 3 — Animation

- [x] **14. Animate mode**: enter or exit from the current board. A frame strip shows the frame count and current frame.
- [x] **15. Frames**: add frame (capture state), delete last frame, clear animation.
- [x] **16. Playback**: play/pause with smooth interpolation of position and shortest-path rotation. Step forward and back. One configurable frame duration.
- [x] **17. Continue after playback**: the board ends on the last frame, and adding a frame continues from there.
- [x] **18. Save/load animations**: in localStorage, and included in export/import.

## Phase 4 — Frame editing (nice to have)

- [x] **19. Jump to frame**: select any frame to view or edit it.
- [x] **20. Insert/delete mid-sequence**: insert a frame after the current one, delete the current frame.
  - "+ Add frame" inserts after the current frame (appends when on the last). "Update frame" replaces the current frame with the board. "Delete frame" removes the current frame.

## Phase 5 — Deploy

- [ ] **21. GitHub Pages**: add a GitHub remote and push, turn on Pages, check it works on the iPad. Add a README with the URL and usage.
  - Done: README with usage and Pages instructions.
  - Done: pushed to git@github.com:anobleperson/canoe-polo-tactics.git (MIT License kept), live URL added to README.
  - Done: Pages enabled (main, / root). https://anobleperson.github.io/canoe-polo-tactics/ is live and serves every file.
  - Left: the user tests on the iPad and TV (also covers the outstanding checks in steps 11 and 13).

## Phase 6 — Offline

- [x] **22. Offline / home screen**: service worker caches all app files (cache-first, atomic per version), web app manifest, PNG home-screen icons, and an update notice.
  - `sw.js`'s file list and version are generated by `tools/update-sw.py`. The pre-commit hook in `tools/hooks` runs it (enable with `git config core.hooksPath tools/hooks`).
  - The service worker isn't registered on localhost unless the URL has `?sw`, so local edits aren't cached.
  - Still to do: the user checks it on an iPhone/iPad in airplane mode.

## Phase 7 — Sharing

- [x] **23. Share link viewer**: links open in a locked viewer with Play/Replay, a progress bar, Save, Edit and Close, replacing the Cancel/Open/Open & save dialog.
- [x] **24. Steady playback and optional pause**: no easing between frames (it looked like a stop at each frame). Optional pause at each frame per animation (none / 0.5 / 1 / 2 s), saved and shared.
- [x] **25. Accessible viewer**: shared animations wait for Play when Reduce Motion is on, the board has a text alternative while viewing, and red boats meet WCAG 2.2 AA contrast.

## Phase 8 — Starting positions

- [x] **26. Starting positions**: a Positions row with a menu for each team (Defence 1-3-1, 2 & 2, Chasing 3 and Attack 1-2-2) and Undo. Data in `js/positions.js`, controls in `js/position-bar.js`.

## Phase 9 — Phone layout

- [x] **27. Buttons that fit on a phone**: Save / Load and the animation bar wrap instead of cutting off buttons and names, and the hint text in boxes meets WCAG 2.2 AA contrast.

## Phase 10 — More than one ball

- [x] **28. More than one ball**: the Positions row becomes the Set up row, with its button last in the toolbar, and gains a Balls menu that puts 1 to 4 balls on the board. On an upright phone the team menus are stacked as a pair. Each frame keeps its own balls. Saves and share links with one ball are unchanged, and further balls are added after the first (`extraBalls` in the state, extra numbers at the end of a packed frame).

## Phase 11 — Short screens

- [x] **29. Short screens**: on a screen up to 500 pixels high, such as a phone held sideways, the title is hidden and the toolbar is tighter so it fits on one line. Where that screen is also at least 600 pixels wide, the Set up and animate controls go in one column beside the pitch, so the pitch keeps the full height. The animate bar is moved in the page to match (`arrangeForScreen` in `js/main.js`, `arrange` in `js/animate-mode.js`).
