import { POSITIONS, placeTeam, teamSpots, setTeamSpots, sameSpots } from './positions.js';
import { h, button } from './ui.js';

const TEAMS = [
  { team: 'b', name: 'White team' },
  { team: 'a', name: 'Red team' },
];

// Row under the toolbar with a menu of starting positions for each team.
//
// A menu shows the position its team is in, and goes back to "Starting
// position" once a boat is moved, so the same position can be chosen again.
// There's no "are you sure?": Undo steps back through the choices instead.
//
// app provides:
//   state()    current board state
//   locked()   the board can't be changed just now (an animation is playing)
//   changed()  the boats were moved: re-render
export class PositionBar {
  constructor(bar, app) {
    this.bar = bar;
    this.app = app;
    this.history = []; // [{ name, before, after }], newest last
    this.toggleBtn = button('Positions', () => this.toggle(), { 'aria-expanded': 'false', 'aria-controls': bar.id });
    this.menus = TEAMS.map(({ team, name }) => {
      const select = h('select', {}, [
        h('option', { value: '', text: 'Starting position' }),
        ...POSITIONS.map((p) => h('option', { value: p.id, text: p.label })),
      ]);
      select.addEventListener('change', () => this.choose(team, name, select.value));
      bar.append(h('label', {}, [h('span', { text: name }), select]));
      return { team, select };
    });
    this.undoBtn = button('Undo', () => this.undo());
    this.status = h('div', { class: 'visually-hidden', role: 'status' });
    bar.append(this.undoBtn, this.status);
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
