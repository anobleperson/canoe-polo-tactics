import { PITCH } from './pitch.js';

// Common starting positions. Either team can take any of them.
//
// Each spot is [metres out from the goal line, metres across from the middle
// of the goal, angle], in player number order, for the right-hand goal.
// Angle 180 faces out from that goal and 0 faces towards it.
export const POSITIONS = [
  {
    id: 'defence-1-3-1',
    label: 'Defence 1-3-1',
    spots: [[0.3, 0, 180], [3, -3.1, 180], [3.7, 0, 180], [3, 3.1, 180], [6.8, 0, 270]],
  },
  {
    id: 'defence-2-2',
    label: 'Defence 2 & 2',
    spots: [[0.3, 0, 180], [2.95, -1.1, 152], [2.95, 1.1, 208], [5.4, -1.1, 152], [5.4, 1.1, 208]],
  },
  {
    id: 'defence-chasing-3',
    label: 'Defence Chasing 3',
    spots: [[0.3, 0, 180], [6.4, 0.1, 199], [13.1, -8.5, 152], [17.1, 0, 180], [13.1, 8.5, 208]],
  },
  {
    id: 'attack-1-2-2',
    label: 'Attack 1-2-2',
    attack: true,
    spots: [[12.1, 0, 0], [5.5, -10.1, 45], [5.5, 10.1, 315], [3.9, -2.3, 0], [3.9, 2.3, 0]],
  },
];

// Where a position puts a team's boats: [{ id, x, y, angle }].
// Full court: team A defends the left-hand goal and team B the right, and each
// attacks the other's. Half court: both use the one goal that shows.
export function placeTeam(position, team, court) {
  const { length: L, width: W } = PITCH;
  const ownGoalOnLeft = team === 'a';
  const left = court === 'full' && ownGoalOnLeft !== Boolean(position.attack);
  return position.spots.map(([out, across, angle], i) => ({
    id: `${team}${i + 1}`,
    x: left ? out : L - out,
    y: W / 2 + (left ? -across : across),
    angle: left ? (angle + 180) % 360 : angle,
  }));
}

export function teamSpots(state, team) {
  return state.pieces.filter((p) => p.team === team).map(({ id, x, y, angle }) => ({ id, x, y, angle }));
}

// Move one team's boats. The other team and the ball stay put.
export function setTeamSpots(state, spots) {
  for (const spot of spots) Object.assign(state.pieces.find((p) => p.id === spot.id), spot);
}

// Near enough to be the same place: share links round to 10 cm and 1 degree.
export function sameSpots(a, b) {
  return a.every((p) => {
    const q = b.find((s) => s.id === p.id);
    const turn = Math.abs(((((p.angle - q.angle) % 360) + 540) % 360) - 180);
    return Math.abs(p.x - q.x) < 0.06 && Math.abs(p.y - q.y) < 0.06 && turn < 1.5;
  });
}
