import { Animation, Player } from './animation.js';
import { cloneState } from './state.js';
import { h, button, iconButton, setIcon } from './ui.js';

const AUTOPLAY_DELAY = 2000; // ms on the first frame before an animation starts

// With Reduce Motion (or the browser's equivalent) turned on, an animation
// waits for Play instead of starting by itself.
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// Simple view of a shared setup or animation: the pitch and one slim bar, with
// the board locked. The board underneath is put back on close.
//
// app provides:
//   state()              current board state
//   setState(s)          replace the board state and re-render
//   save(shared)         keep a copy on this device (async)
//   edit(shared, saved)  open in the full app; saved is the board to replace
//   onToggle(active)     the viewer was opened or closed
//   describe(text)       set the board's text alternative (null when closed)
export class Viewer {
  constructor(bar, app) {
    this.bar = bar;
    this.app = app;
    this.active = false;
    this.shared = null;
    this.anim = null; // set when there is something to play
    this.pos = 0; // frame position; fractional while between frames
    this.saved = null; // the board to restore on close
    this.autoplay = null; // pending timer for the automatic start
    this.player = new Player((pos) => {
      this.pos = pos;
      this.show();
      this.update();
    });
    this.build();
  }

  build() {
    this.name = h('div', { class: 'view-name' });
    this.playBtn = iconButton('play', 'Play', () => this.togglePlay(), { class: 'btn primary' });
    this.progress = h('input', {
      type: 'range',
      class: 'view-progress',
      min: '0',
      step: 'any',
      'aria-label': 'Position in the animation',
    });
    this.progress.addEventListener('input', () => this.seek(Number(this.progress.value)));
    this.transport = h('div', { class: 'view-transport' }, [this.playBtn, this.progress]);
    this.saveBtn = button('Save', () => this.save());
    this.bar.append(
      this.name,
      this.transport,
      h('div', { class: 'view-actions' }, [
        this.saveBtn,
        button('Edit', () => {
          this.cancelAutoplay();
          this.app.edit(this.shared, this.saved);
        }),
        button('Close', () => this.close()),
      ]),
    );
  }

  get playing() {
    return this.player.playing;
  }

  // Opens on the first frame. An animation starts by itself after 2 seconds,
  // unless Reduce Motion is on, when it waits for the viewer to press Play.
  open(shared) {
    this.cancelAutoplay();
    this.player.stop();
    if (!this.active) this.saved = cloneState(this.app.state());
    this.shared = shared;
    const anim = shared.kind === 'animations' ? Animation.fromJSON(shared.data) : null;
    this.anim = anim && anim.last > 0 ? anim : null;
    this.pos = 0;
    this.active = true;
    this.name.textContent = shared.name;
    this.name.title = shared.name;
    this.saveBtn.textContent = 'Save';
    this.saveBtn.disabled = false;
    this.transport.hidden = !this.anim;
    if (this.anim) this.progress.max = this.anim.last;
    this.bar.hidden = false;
    this.app.onToggle(true);
    this.app.describe(`${this.anim ? 'Animation' : 'Setup'} on a canoe polo pitch: ${shared.name}`);
    this.show();
    this.update();
    if (this.anim && !reduceMotion.matches) {
      this.autoplay = setTimeout(() => this.togglePlay(), AUTOPLAY_DELAY);
    }
  }

  cancelAutoplay() {
    clearTimeout(this.autoplay);
    this.autoplay = null;
  }

  close() {
    this.cancelAutoplay();
    this.player.stop();
    this.active = false;
    this.bar.hidden = true;
    this.app.setState(this.saved);
    this.saved = null;
    this.app.describe(null);
    this.app.onToggle(false);
  }

  show() {
    this.app.setState(this.anim ? this.anim.stateAt(this.pos) : cloneState(this.frameOne()));
  }

  // A setup, or the only frame of a one-frame animation.
  frameOne() {
    return this.shared.kind === 'setups' ? this.shared.data : this.shared.data.frames[0];
  }

  togglePlay() {
    this.cancelAutoplay();
    if (!this.anim) return;
    if (this.playing) {
      this.player.stop();
    } else {
      if (this.pos >= this.anim.last) {
        this.pos = 0;
        this.show();
      }
      this.player.play(this.anim, this.pos, this.anim.last, () => this.update());
    }
    this.update();
  }

  seek(pos) {
    this.cancelAutoplay();
    this.player.stop();
    this.pos = pos;
    this.show();
    this.update();
  }

  async save() {
    await this.app.save(this.shared);
    this.saveBtn.textContent = 'Saved';
    this.saveBtn.disabled = true;
  }

  update() {
    if (!this.anim) return;
    if (this.playing) setIcon(this.playBtn, 'pause', 'Pause');
    else if (this.pos >= this.anim.last) setIcon(this.playBtn, 'replay', 'Replay');
    else setIcon(this.playBtn, 'play', 'Play');
    this.progress.value = this.pos;
  }
}
