import { PITCH } from './pitch.js';

export const BOAT = { length: 3, width: 0.61 };
export const PLAYERS_PER_TEAM = 5;
export const TEAMS = ['a', 'b'];
export const MAX_BALLS = 4;

// Board state is plain JSON-serialisable data, in pitch metres.
// Angles are degrees; 0 points the bow towards +x (the right-hand goal).
//
// {
//   court: 'full' | 'half',
//   pieces: [{ id, team, number, x, y, angle }],
//   ball: { x, y },
//   extraBalls?: [{ x, y }, ...]
// }
//
// There is always one ball. A second, third and fourth ball are kept in
// extraBalls, which is left out when there is only one ball, so a one-ball
// board is stored exactly as it was before there could be more.

export function startingState(court = 'full') {
  const { length: L, width: W } = PITCH;
  const inset = BOAT.length / 2 + 0.3;
  // Full court: teams on their own goal lines.
  // Half court: team A on the halfway line, team B on the goal line.
  const leftX = court === 'half' ? L / 2 + inset : inset;
  const rightX = L - inset;

  const pieces = [];
  for (const team of TEAMS) {
    for (let i = 0; i < PLAYERS_PER_TEAM; i++) {
      pieces.push({
        id: `${team}${i + 1}`,
        team,
        number: i + 1,
        x: team === 'a' ? leftX : rightX,
        y: (W * (i + 1)) / (PLAYERS_PER_TEAM + 1),
        angle: team === 'a' ? 0 : 180,
      });
    }
  }
  return { court, pieces, ball: { x: (leftX + rightX) / 2, y: W / 2 } };
}

// Every ball on the board, the first one first.
export function ballList(state) {
  return [state.ball, ...(state.extraBalls || [])];
}

// Ids for the balls, as used on the board: 'ball', 'ball2', 'ball3', 'ball4'.
export const ballId = (i) => (i === 0 ? 'ball' : `ball${i + 1}`);
export const isBallId = (id) => /^ball[2-9]?$/.test(id || '');

export function findBall(state, id) {
  return ballList(state)[id === 'ball' ? 0 : Number(id.slice(4)) - 1];
}

// Set the balls after the first one. An empty list removes the key.
export function setExtraBalls(state, extra) {
  if (extra.length) state.extraBalls = extra;
  else delete state.extraBalls;
}

export function cloneState(state) {
  return JSON.parse(JSON.stringify(state));
}

export function sameState(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

// Make loaded data safe to use: fill anything missing from the starting state.
export function normaliseState(data) {
  const court = data?.court === 'half' ? 'half' : 'full';
  const base = startingState(court);
  const num = (v, d) => (Number.isFinite(v) ? v : d);
  const pieces = base.pieces.map((p) => {
    const saved = data?.pieces?.find((s) => s.id === p.id) || {};
    return { ...p, x: num(saved.x, p.x), y: num(saved.y, p.y), angle: num(saved.angle, p.angle) };
  });
  const ball = { x: num(data?.ball?.x, base.ball.x), y: num(data?.ball?.y, base.ball.y) };
  const extraBalls = (Array.isArray(data?.extraBalls) ? data.extraBalls : [])
    .filter((b) => Number.isFinite(b?.x) && Number.isFinite(b?.y))
    .slice(0, MAX_BALLS - 1)
    .map((b) => ({ x: b.x, y: b.y }));
  return extraBalls.length ? { court, pieces, ball, extraBalls } : { court, pieces, ball };
}
