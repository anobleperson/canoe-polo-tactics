import { POSITIONS, placeTeam, teamSpots, setTeamSpots, sameSpots } from './positions.js';
import { startingState, ballList, setExtraBalls, MAX_BALLS } from './state.js';
import { h, button } from './ui.js';

const TEAMS = [
  { team: 'b', name: 'White team' },
  { team: 'a', name: 'Red team' },
];

// Distance between the places where balls are added.
const BALL_GAP = 1.5;

// The Set up row under the toolbar: a menu of starting positions for each
// team, Undo for those, and a menu for the number of balls on the board.
//
// A menu shows the position its team is in, and goes back to "Starting
// position" once a boat is moved, so the same position can be chosen again.
// There's no "are you sure?": Undo steps back through the choices instead.
//
// The Balls menu shows how many balls are on the board. A lower number takes
// away the ball added last; choosing the higher number again puts it back
// where it was. Undo is for the teams only.
//
// app provides:
//   state()    current board state
//   locked()   the board can't be changed just now (an animation is playing)
//   clamp(x,y) keep a point inside the visible area
//   changed()  the boats or balls were changed: re-render
export class PositionBar {
  constructor(bar, app) {
    this.bar = bar;
    this.app = app;
    this.history = []; // [{ name, before, after }], newest last
    this.toggleBtn = button('Set up', () => this.toggle(), { 'aria-expanded': 'false', 'aria-controls': bar.id });
    this.menus = TEAMS.map(({ team, name }) => {
      const select = h('select', {}, [
        h('option', { value: '', text: 'Starting position' }),
        ...POSITIONS.map((p) => h('option', { value: p.id, text: p.label })),
      ]);
      select.addEventListener('change', () => this.choose(team, name, select.value));
      bar.append(h('label', { class: 'team' }, [h('span', { text: name }), select]));
      return { team, select };
    });
    this.removedBalls = []; // where balls taken away were, newest last
    this.ballSelect = h(
      'select',
      {},
      Array.from({ length: MAX_BALLS }, (_, i) => h('option', { value: i + 1, text: String(i + 1) })),
    );
    this.ballSelect.addEventListener('change', () => this.setBalls(Number(this.ballSelect.value)));
    // Undo sits beside the team menus it undoes; Balls, which is separate
    // from the positions, comes last.
    this.undoBtn = button('Undo', () => this.undo());
    this.status = h('div', { class: 'visually-hidden', role: 'status' });
    bar.append(this.undoBtn, h('label', {}, [h('span', { text: 'Balls' }), this.ballSelect]), this.status);
  }

  toggle() {
    this.bar.hidden = !this.bar.hidden;
    this.toggleBtn.classList.toggle('active', !this.bar.hidden);
    this.toggleBtn.setAttribute('aria-expanded', !this.bar.hidden);
    this.update();
  }

  choose(team, name, id) {
    const position = POSITIONS.find((p) => p.id === id);
    if (position && !this.app.locked()) {
      const state = this.app.state();
      const before = teamSpots(state, team);
      const after = placeTeam(position, team, state.court);
      setTeamSpots(state, after);
      this.history.push({ name, before, after });
      this.status.textContent = `${name} in ${position.label}`;
      this.app.changed();
    }
    this.update();
  }

  // Put n balls on the board (1 to MAX_BALLS). The first ball is never removed.
  setBalls(n) {
    const state = this.app.state();
    const extra = [...(state.extraBalls || [])];
    if (!this.app.locked() && n >= 1 && n <= MAX_BALLS && n !== extra.length + 1) {
      while (extra.length + 1 > n) this.removedBalls.push(extra.pop());
      while (extra.length + 1 < n) {
        const back = this.removedBalls.pop();
        const spot = back || this.freeSpot([state.ball, ...extra]);
        extra.push(this.app.clamp(spot.x, spot.y));
      }
      setExtraBalls(state, extra);
      this.status.textContent = n === 1 ? '1 ball on the board' : `${n} balls on the board`;
      this.app.changed();
    }
    this.update();
  }

  // A place for a new ball: beside where the first ball starts, in a line
  // across the pitch, clear of the balls already on the board.
  freeSpot(balls) {
    const start = startingState(this.app.state().court).ball;
    const clear = (y) => balls.every((b) => Math.hypot(b.x - start.x, b.y - y) >= BALL_GAP - 0.01);
    for (let k = 0; k <= 2 * MAX_BALLS; k++) {
      for (const y of [start.y + k * BALL_GAP, start.y - k * BALL_GAP]) {
        if (clear(y)) return { x: start.x, y };
      }
    }
    return { x: start.x, y: start.y };
  }

  // The board was reset or replaced: balls taken away earlier don't come back.
  forgetBalls() {
    this.removedBalls = [];
  }

  // The last choice, if its boats are still where it put them. Once they've
  // been moved by hand, undoing would lose that work, so it isn't offered.
  lastChoice() {
    const last = this.history.at(-1);
    if (!last) return null;
    const now = teamSpots(this.app.state(), last.after[0].id[0]);
    return sameSpots(last.after, now) ? last : null;
  }

  undo() {
    const last = this.lastChoice();
    if (!last || this.app.locked()) return;
    const hadFocus = document.activeElement === this.undoBtn;
    this.history.pop();
    setTeamSpots(this.app.state(), last.before);
    this.status.textContent = `${last.name} moved back`;
    this.app.changed();
    this.update();
    // Don't leave keyboard focus on a button that has just been disabled. Not
    // moved to a menu: on an iPhone, focusing one opens it.
    if (hadFocus && this.undoBtn.disabled) this.toggleBtn.focus();
  }

  // Match the menus and Undo to the board.
  update() {
    if (this.bar.hidden) return;
    const state = this.app.state();
    const locked = this.app.locked();
    this.ballSelect.value = ballList(state).length;
    this.ballSelect.disabled = locked;
    for (const { team, select } of this.menus) {
      const now = teamSpots(state, team);
      const match = POSITIONS.find((p) => sameSpots(placeTeam(p, team, state.court), now));
      select.value = match ? match.id : '';
      select.disabled = locked;
    }
    const last = this.lastChoice();
    this.undoBtn.textContent = last ? `Undo ${last.name.toLowerCase()}` : 'Undo';
    this.undoBtn.disabled = locked || !last;
  }
}
