import { toSvgPoint } from './svg.js';
import { findBall, isBallId } from './state.js';

const ROTATE_STEP = 15;
const NUDGE = 0.25;

const toDeg = (rad) => (rad * 180) / Math.PI;
export const normAngle = (a) => ((a % 360) + 360) % 360;

// Pointer, wheel and keyboard handling for the board.
//
// app provides:
//   state()            current board state
//   viewAngle()        screen rotation of the view in degrees
//   selectedId()       id of the selected boat or null
//   select(id)         select a boat (or null)
//   clamp(x, y)        keep a point inside the visible area
//   raise(id)          draw a piece on top
//   changed()          state was modified, re-render
//   mode()             'move' | 'draw'
//   locked()           true while input should be ignored (e.g. playback)
//   lines              LineLayer (for draw mode), optional
//   onGestureEnd()     a drag/rotate finished (optional)
export function attachInput(svg, world, app) {
  // One entry per active pointer, so several fingers can act at once.
  const gestures = new Map();

  const capture = (id) => {
    try {
      svg.setPointerCapture(id);
    } catch {
      // Pointer already gone; nothing to capture.
    }
  };

  const findPiece = (state, id) =>
    isBallId(id) ? findBall(state, id) : state.pieces.find((p) => p.id === id);

  const vecAngle = (a, b) => toDeg(Math.atan2(b.y - a.y, b.x - a.x));

  // A boat drag that a new finger should turn into a two-finger twist:
  // the drag on the touched boat, or the only boat drag if the finger landed
  // on open water. Returns [pointerId, gesture] or null.
  function findTwistTarget(touchedId) {
    if (isBallId(touchedId)) return null;
    const drags = [...gestures].filter(([, g]) => g.kind === 'drag' && !isBallId(g.id));
    const twisted = new Set([...gestures.values()].filter((g) => g.kind === 'twist').map((g) => g.anchorId));
    const free = drags.filter(([pid]) => !twisted.has(pid));
    if (touchedId) return free.find(([, g]) => g.id === touchedId) || null;
    return free.length === 1 && drags.length === 1 ? free[0] : null;
  }

  // Update any twist that involves this pointer.
  function updateTwists(pointerId) {
    for (const [pid, g] of gestures) {
      if (g.kind !== 'twist' || (pid !== pointerId && g.anchorId !== pointerId)) continue;
      const anchor = gestures.get(g.anchorId);
      const piece = findPiece(app.state(), g.id);
      if (!anchor || !piece) continue;
      piece.angle = normAngle(g.startAngle + vecAngle(anchor.last, g.last) - g.startVec);
    }
  }

  svg.addEventListener('pointerdown', (e) => {
    if (e.button !== undefined && e.button > 0) return;
    if (app.locked?.()) return;
    const p = toSvgPoint(world, e);
    const state = app.state();

    if (app.mode() === 'draw' && app.lines) {
      capture(e.pointerId);
      app.lines.start(e.pointerId, p);
      gestures.set(e.pointerId, { kind: 'line' });
      e.preventDefault();
      return;
    }

    const handle = e.target.closest('[data-handle]');
    const pieceNode = e.target.closest('[data-id]');
    const twistTarget = findTwistTarget(pieceNode && !handle ? pieceNode.dataset.id : null);

    if (twistTarget) {
      // Second finger on a boat that is being dragged (on the boat itself or on
      // open water): twisting the two fingers rotates the boat.
      const [anchorId, anchor] = twistTarget;
      const piece = findPiece(state, anchor.id);
      gestures.set(e.pointerId, {
        kind: 'twist',
        id: anchor.id,
        anchorId,
        last: p,
        startVec: vecAngle(anchor.last, p),
        startAngle: piece.angle,
      });
    } else if (handle) {
      const id = handle.dataset.handle;
      gestures.set(e.pointerId, { kind: 'rotate', id });
    } else if (pieceNode) {
      const id = pieceNode.dataset.id;
      const piece = findPiece(state, id);
      gestures.set(e.pointerId, { kind: 'drag', id, last: p, dx: piece.x - p.x, dy: piece.y - p.y });
      app.raise(id);
      if (!isBallId(id)) app.select(id);
    } else {
      app.select(null);
      return;
    }
    capture(e.pointerId);
    e.preventDefault();
  });

  svg.addEventListener('pointermove', (e) => {
    const g = gestures.get(e.pointerId);
    if (!g) return;
    const p = toSvgPoint(world, e);

    if (g.kind === 'line') {
      app.lines.extend(e.pointerId, p);
      return;
    }

    g.last = p;
    const piece = findPiece(app.state(), g.id);
    if (!piece) return;

    if (g.kind === 'drag') {
      const c = app.clamp(p.x + g.dx, p.y + g.dy);
      piece.x = c.x;
      piece.y = c.y;
    } else if (g.kind === 'rotate') {
      let a = toDeg(Math.atan2(p.y - piece.y, p.x - piece.x));
      if (e.shiftKey) a = Math.round(a / ROTATE_STEP) * ROTATE_STEP;
      piece.angle = normAngle(a);
    }
    updateTwists(e.pointerId);
    app.changed();
  });

  const end = (e) => {
    const g = gestures.get(e.pointerId);
    if (!g) return;
    gestures.delete(e.pointerId);
    // A twist ends when either of its fingers lifts.
    for (const [pid, other] of gestures) {
      if (other.kind === 'twist' && other.anchorId === e.pointerId) gestures.delete(pid);
    }
    if (g.kind === 'line') app.lines.end(e.pointerId);
    else app.onGestureEnd?.();
  };
  svg.addEventListener('pointerup', end);
  svg.addEventListener('pointercancel', end);

  // Mouse wheel over a boat rotates it.
  svg.addEventListener(
    'wheel',
    (e) => {
      const node = e.target.closest('[data-id]');
      const id = node?.dataset.id;
      if (!id || isBallId(id) || app.locked?.()) return;
      e.preventDefault();
      const piece = findPiece(app.state(), id);
      piece.angle = normAngle(piece.angle + Math.sign(e.deltaY) * (e.shiftKey ? 5 : ROTATE_STEP));
      app.select(id);
      app.changed();
      app.onGestureEnd?.();
    },
    { passive: false },
  );

  // Keyboard: rotate / nudge the selected boat.
  window.addEventListener('keydown', (e) => {
    if (e.target.closest('input, textarea, select, dialog')) return;
    const id = app.selectedId();
    if (e.key === 'Escape') {
      app.select(null);
      return;
    }
    if (!id || app.locked?.()) return;
    const piece = findPiece(app.state(), id);
    const step = e.shiftKey ? 5 : ROTATE_STEP;
    const move = e.shiftKey ? 1 : NUDGE;
    // Arrow keys move in screen directions, so undo the view rotation.
    const nudge = (sx, sy) => {
      const a = (-app.viewAngle() * Math.PI) / 180;
      const dx = sx * Math.cos(a) - sy * Math.sin(a);
      const dy = sx * Math.sin(a) + sy * Math.cos(a);
      Object.assign(piece, app.clamp(piece.x + dx * move, piece.y + dy * move));
    };
    let handled = true;
    switch (e.key) {
      case 'q': case 'Q': case '[': piece.angle = normAngle(piece.angle - step); break;
      case 'e': case 'E': case ']': piece.angle = normAngle(piece.angle + step); break;
      case 'ArrowLeft': nudge(-1, 0); break;
      case 'ArrowRight': nudge(1, 0); break;
      case 'ArrowUp': nudge(0, -1); break;
      case 'ArrowDown': nudge(0, 1); break;
      default: handled = false;
    }
    if (handled) {
      e.preventDefault();
      app.changed();
      app.onGestureEnd?.();
    }
  });
}
