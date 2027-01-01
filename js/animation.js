import { cloneState, normaliseState } from './state.js';

export const DURATIONS = [0.5, 1, 1.5, 2, 3]; // seconds per frame transition
export const DEFAULT_DURATION = 1.5;
export const HOLDS = [0, 0.5, 1, 2]; // optional pause (seconds) on reaching each frame

const lerp = (a, b, t) => a + (b - a) * t;

// Rotate the short way round, e.g. 350 -> 10 goes through 0.
function lerpAngle(a, b, t) {
  const d = ((((b - a) % 360) + 540) % 360) - 180;
  return (((a + d * t) % 360) + 360) % 360;
}

// Board state between frames a and b, t in [0, 1]. Movement is at a steady
// speed (no easing), so pieces flow through a frame without slowing down.
//
// The frames can have different numbers of balls. Between two frames the balls
// shown are those of the earlier frame: one that is also in the later frame
// moves to its place there, and one that is not stays where it is. A ball that
// is new in the later frame appears when the animation reaches that frame.
export function interpolate(a, b, t) {
  const extraBalls = (a.extraBalls || []).map((p, i) => {
    const q = b.extraBalls?.[i] || p;
    return { x: lerp(p.x, q.x, t), y: lerp(p.y, q.y, t) };
  });
  return {
    court: a.court,
    pieces: a.pieces.map((p) => {
      const q = b.pieces.find((x) => x.id === p.id) || p;
      return { ...p, x: lerp(p.x, q.x, t), y: lerp(p.y, q.y, t), angle: lerpAngle(p.angle, q.angle, t) };
    }),
    ball: { x: lerp(a.ball.x, b.ball.x, t), y: lerp(a.ball.y, b.ball.y, t) },
    ...(extraBalls.length ? { extraBalls } : {}),
  };
}

// A sequence of board states (keyframes) on one court.
export class Animation {
  constructor(first, duration = DEFAULT_DURATION, hold = 0) {
    this.frames = [cloneState(first)];
    this.duration = duration;
    this.hold = hold;
  }

  get court() {
    return this.frames[0].court;
  }

  get last() {
    return this.frames.length - 1;
  }

  // Board state at a (possibly fractional) frame position.
  stateAt(pos) {
    const i = Math.min(Math.floor(pos), this.last);
    const t = pos - i;
    if (t <= 0 || i >= this.last) return cloneState(this.frames[i]);
    return interpolate(this.frames[i], this.frames[i + 1], t);
  }

  toJSON() {
    return { duration: this.duration, hold: this.hold, frames: this.frames };
  }

  static fromJSON(data) {
    const frames = (data?.frames || []).map(normaliseState);
    if (!frames.length) throw new Error('Animation has no frames.');
    const court = frames[0].court;
    const anim = new Animation(
      frames[0],
      DURATIONS.includes(data.duration) ? data.duration : DEFAULT_DURATION,
      HOLDS.includes(data.hold) ? data.hold : 0,
    );
    anim.frames = frames.map((f) => ({ ...f, court }));
    return anim;
  }
}

// Drives playback from one frame position to another with requestAnimationFrame.
// Playback starts moving at once; if the animation has a hold, it pauses for
// that long on reaching each frame before the final one.
export class Player {
  constructor(onFrame) {
    this.onFrame = onFrame; // (pos) => void
    this.raf = null;
  }

  get playing() {
    return this.raf !== null;
  }

  play(anim, from, to, onDone) {
    this.stop();
    let pos = from;
    let wait = 0; // seconds of hold left at the current frame
    let lastTime = null;
    const tick = (now) => {
      if (lastTime !== null) {
        let dt = (now - lastTime) / 1000;
        const held = Math.min(wait, dt);
        wait -= held;
        dt -= held;
        if (dt > 0) {
          const nextFrame = Math.floor(pos) + 1;
          let next = pos + dt / anim.duration;
          if (anim.hold > 0 && next >= nextFrame && nextFrame < to) {
            next = nextFrame;
            wait = anim.hold;
          }
          pos = Math.min(to, next);
        }
      }
      lastTime = now;
      this.onFrame(pos);
      if (pos >= to) {
        this.raf = null;
        onDone?.();
        return;
      }
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  stop() {
    if (this.raf !== null) cancelAnimationFrame(this.raf);
    this.raf = null;
  }
}
