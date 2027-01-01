import { drawPitch, applyView, viewRect, viewRotation } from './pitch.js';
import { el } from './svg.js';
import { startingState, sameState, cloneState, normaliseState, ballList } from './state.js';
import { PieceLayer, pieceDefs } from './pieces.js';
import { attachInput } from './input.js';
import { LineLayer } from './lines.js';
import { openLibrary } from './library.js';
import { Animation } from './animation.js';
import { AnimateMode } from './animate-mode.js';
import { PositionBar } from './position-bar.js';
import { Viewer } from './viewer.js';
import { readShare } from './share.js';
import * as storage from './storage.js';
import { h, button, segmented, confirmDialog } from './ui.js';

const svg = document.getElementById('board');
const tools = document.getElementById('tools');

let state = startingState('full');
let mode = 'move';

// Everything on the board lives in one group, in pitch metres.
const world = el('g', { id: 'world' });
svg.append(el('defs', {}, [LineLayer.defs(), pieceDefs()]), world);
world.appendChild(drawPitch());
const lines = new LineLayer(world);
const pieces = new PieceLayer(world);

const isLandscape = () => svg.clientWidth >= svg.clientHeight;
const rotation = () => viewRotation(state.court, isLandscape());

function render() {
  const angle = rotation();
  applyView(svg, world, state.court, angle);
  pieces.render(state, angle);
  positionBar.update();
}

new ResizeObserver(render).observe(svg);

// Keep piece centres inside the visible area.
function clamp(x, y) {
  const r = viewRect(state.court);
  const inset = 0.4;
  return {
    x: Math.min(Math.max(x, r.x + inset), r.x + r.w - inset),
    y: Math.min(Math.max(y, r.y + inset), r.y + r.h - inset),
  };
}

function boardChanged() {
  return !sameState(state, startingState(state.court)) || lines.count > 0;
}

async function reset() {
  if (boardChanged()) {
    const ok = await confirmDialog('Reset the board to the starting positions?', { ok: 'Reset', danger: true });
    if (!ok) return;
  }
  state = startingState(state.court);
  pieces.selectedId = null;
  lines.clear();
  positionBar.forgetBalls();
  render();
}

function setMode(m) {
  mode = m;
  svg.dataset.mode = m;
  modeToggle.set(m);
  if (m === 'draw') pieces.selectedId = null;
  render();
}

// Switch between full and half court. An untouched board switches to that
// court's starting layout; otherwise pieces are kept and any outside the new
// view are pulled to its edge.
function setCourt(court) {
  if (court === state.court) return;
  if (!sameState(state, startingState(state.court))) {
    state.court = court;
    for (const p of [...state.pieces, ...ballList(state)]) Object.assign(p, clamp(p.x, p.y));
  } else {
    state = startingState(court);
  }
  lines.clear();
  courtToggle.set(court);
  render();
}

// Replace the board with a loaded state.
function loadState(data) {
  positionBar.forgetBalls();
  state = normaliseState(data);
  pieces.selectedId = null;
  lines.clear();
  courtToggle.set(state.court);
  render();
}

// Load a saved animation and enter animate mode with it.
function loadAnimation(data) {
  const anim = Animation.fromJSON(data);
  positionBar.forgetBalls();
  pieces.selectedId = null;
  lines.clear();
  animate.enter(anim);
}

// Open a shared link (from the address bar or pasted into Save / Load).
// Resolves false if the text isn't a share link.
async function openShared(text) {
  let shared;
  try {
    shared = await readShare(text);
  } catch (err) {
    await confirmDialog(`Couldn't open the shared link. ${err.message}`, { ok: 'OK', cancel: 'Close' });
    return true;
  }
  if (!shared) {
    await confirmDialog("That doesn't look like a Canoe Polo Tactics share link.", { ok: 'OK', cancel: 'Close' });
    return false;
  }
  viewer.open(shared);
  return true;
}

// Move a shared item from the viewer into the full app. saved is the board
// the viewer is covering, which this replaces.
async function editShared(shared, saved) {
  const busy = animate.active
    ? animate.isDirty()
    : !sameState(saved, startingState(saved.court)) || lines.count > 0;
  if (busy) {
    const ok = await confirmDialog('Open this for editing? Unsaved work on the board will be lost.', { ok: 'Open' });
    if (!ok) return;
  }
  viewer.close();
  if (animate.active && shared.kind === 'setups') animate.leave();
  if (shared.kind === 'setups') loadState(shared.data);
  else loadAnimation(shared.data);
}

function openSaved() {
  const linkOptions = { onOpenLink: openShared };
  if (animate.active) {
    openLibrary([
      {
        kind: 'animations',
        title: 'Animations',
        getData: () => animate.anim.toJSON(),
        onSaved: () => animate.markSaved(),
        onLoad: loadAnimation,
        confirmLoad: () => animate.isDirty(),
      },
    ], linkOptions);
    return;
  }
  openLibrary([
    {
      kind: 'setups',
      title: 'Setups',
      getData: () => cloneState(state),
      onLoad: loadState,
      confirmLoad: boardChanged,
    },
    { kind: 'animations', title: 'Animations', onLoad: loadAnimation, confirmLoad: boardChanged },
  ], linkOptions);
}

const animate = new AnimateMode(document.getElementById('animbar'), {
  state: () => state,
  setState(s) {
    state = s;
    render();
  },
  deselect() {
    pieces.selectedId = null;
    render();
  },
  onToggle(active) {
    document.body.classList.toggle('animating', active);
    animateBtn.classList.toggle('active', active);
    for (const b of courtToggle.el.querySelectorAll('button')) b.disabled = active;
    resetBtn.disabled = active;
    courtToggle.set(state.court);
    render();
  },
  onUpdate: () => positionBar.update(),
});

// Pinch to zoom is off in the editor, where two fingers rotate a boat, and on
// in the viewer, where boats and their numbers can be small on a phone.
const viewport = document.querySelector('meta[name="viewport"]');
const lockedViewport = viewport.content;
function allowZoom(on) {
  viewport.content = on ? 'width=device-width, initial-scale=1, viewport-fit=cover' : lockedViewport;
}

const viewer = new Viewer(document.getElementById('viewbar'), {
  state: () => state,
  setState(s) {
    state = s;
    render();
  },
  save: (shared) => storage.ready.then(() => storage.putUnique(shared.kind, shared.name, shared.data)),
  edit: editShared,
  // While viewing, the board can't be moved, so it is presented as one image.
  describe(text) {
    if (text) svg.setAttribute('role', 'img');
    else svg.removeAttribute('role');
    svg.setAttribute('aria-label', text || 'Tactics board');
  },
  onToggle(active) {
    document.body.classList.toggle('viewing', active);
    allowZoom(active);
    if (active) {
      animate.player.stop();
      animate.update();
      pieces.selectedId = null;
    } else {
      // The link stays in the address bar while viewing, so a reload keeps it.
      history.replaceState(null, '', location.pathname + location.search);
    }
  },
});

const positionBar = new PositionBar(document.getElementById('posbar'), {
  state: () => state,
  locked: () => animate.playing,
  clamp,
  changed() {
    pieces.selectedId = null;
    render();
    animate.update();
  },
});

attachInput(svg, world, {
  state: () => state,
  viewAngle: rotation,
  selectedId: () => pieces.selectedId,
  select(id) {
    pieces.selectedId = id;
    render();
  },
  clamp,
  raise: (id) => pieces.raise(id),
  changed() {
    render();
    animate.update();
  },
  mode: () => mode,
  locked: () => animate.playing || viewer.active,
  lines,
});

const modeToggle = segmented([['move', 'Move'], ['draw', 'Draw']], mode, setMode);
const courtToggle = segmented([['full', 'Full'], ['half', 'Half']], state.court, setCourt);

const resetBtn = button('Reset', reset);
const animateBtn = button('Animate', () => (animate.active ? animate.exit() : animate.enter()));

tools.append(
  modeToggle.el,
  button('Clear lines', () => lines.clear()),
  courtToggle.el,
  resetBtn,
  animateBtn,
  button('Save / Load', openSaved),
  positionBar.toggleBtn,
);

// Stop Safari page zoom and long-press menus on the board. While viewing, the
// board can't be moved, so pinch to zoom is left on.
for (const type of ['gesturestart', 'gesturechange']) {
  svg.addEventListener(type, (e) => {
    if (!viewer.active) e.preventDefault();
  });
}
svg.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());

// Keyboard shortcuts: D toggles draw mode, C clears lines.
window.addEventListener('keydown', (e) => {
  if (viewer.active && !e.target.closest('dialog')) {
    if (e.key === ' ') {
      e.preventDefault();
      if (!e.repeat) viewer.togglePlay();
    }
    return;
  }
  if (e.target.closest('input, textarea, select, dialog') || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'd' || e.key === 'D') setMode(mode === 'draw' ? 'move' : 'draw');
  else if (e.key === 'c' || e.key === 'C') lines.clear();
  else if (e.key === ' ' && animate.active) {
    e.preventDefault();
    animate.togglePlay();
  }
});

// Offline support. Skipped on localhost (unless ?sw is in the URL) so local
// edits aren't hidden behind the cache.
if ('serviceWorker' in navigator && (location.hostname !== 'localhost' || location.search.includes('sw'))) {
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').catch(() => {});
  // A new version took over: offer a reload (the running page is still the old one).
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || document.querySelector('.update-toast')) return;
    document.body.append(
      h('div', { class: 'update-toast', role: 'status' }, [
        h('span', { text: 'A new version is ready.' }),
        button('Reload', () => location.reload(), { class: 'btn primary' }),
      ]),
    );
  });
  navigator.storage?.persist?.();
}

// Short screens, such as a phone held sideways: the Set up and animate
// controls go in a column beside the pitch (see css), so the pitch keeps the
// full height. The animate bar is moved to sit before the pitch in the page,
// so the keyboard and screen readers go down the column and then to the
// pitch, as the eye does. Keep the query the same as the one in style.css.
const shortScreen = matchMedia('(max-height: 500px) and (min-width: 600px)');
function arrangeForScreen() {
  const short = shortScreen.matches;
  const stage = document.getElementById('stage');
  const focused = document.activeElement;
  if (short) stage.before(animate.bar);
  else stage.after(animate.bar);
  animate.arrange(short);
  // Moving a control in the page drops the focus from it.
  if (animate.bar.contains(focused) && document.activeElement !== focused) focused.focus();
}
shortScreen.addEventListener('change', arrangeForScreen);
arrangeForScreen();

setMode('move');

// Opened from a share link (on load, or when a link is opened while the app
// is already showing): show it in the viewer.
function checkShareLink() {
  if (!location.hash.startsWith('#share=')) return;
  const link = location.href;
  storage.ready.then(() => openShared(link));
}
window.addEventListener('hashchange', checkShareLink);
checkShareLink();
