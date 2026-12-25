// Keyboard handling with controlled horizontal key-repeat: initial move on
// press, then repeats after a delay, then faster auto-repeat.

export const REPEAT_DELAY_MS = 160;
export const REPEAT_RATE_MS = 55;

export class Input {
  constructor({ onMove, onRotate, onSoftDrop, onHardDrop, onHold, onPause, onStart, now = () => performance.now() }) {
    this.onMove = onMove;
    this.onRotate = onRotate;
    this.onSoftDrop = onSoftDrop;
    this.onHardDrop = onHardDrop;
    this.onHold = onHold;
    this.onPause = onPause;
    this.onStart = onStart;
    this.now = now;
    this.repeatDir = 0;
    this.nextRepeatAt = 0;
  }

  attach(element) {
    this.element = element;
    this.onKeyDown = (event) => this.handleKeyDown(event);
    this.onKeyUp = (event) => this.handleKeyUp(event);
    element.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  detach() {
    if (!this.element) return;
    this.element.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    this.element = null;
    this.repeatDir = 0;
  }

  stopRepeat() {
    this.repeatDir = 0;
  }

  update() {
    if (!this.repeatDir || this.now() < this.nextRepeatAt) return;
    this.onMove(this.repeatDir);
    this.nextRepeatAt = this.now() + REPEAT_RATE_MS;
  }

  handleKeyDown(event) {
    const key = event.key;
    switch (key) {
      case 'ArrowLeft':
      case 'a':
        event.preventDefault();
        if (!event.repeat) {
          this.repeatDir = -1;
          this.nextRepeatAt = this.now() + REPEAT_DELAY_MS;
        }
        this.onMove(-1);
        break;
      case 'ArrowRight':
      case 'd':
        event.preventDefault();
        if (!event.repeat) {
          this.repeatDir = 1;
          this.nextRepeatAt = this.now() + REPEAT_DELAY_MS;
        }
        this.onMove(1);
        break;
      case 'ArrowUp':
      case 'x':
        event.preventDefault();
        if (!event.repeat) this.onRotate(1);
        break;
      case 'z':
        event.preventDefault();
        if (!event.repeat) this.onRotate(-1);
        break;
      case 'ArrowDown':
      case 's':
        event.preventDefault();
        if (!event.repeat) this.onSoftDrop(true);
        break;
      case ' ':
        event.preventDefault();
        if (!event.repeat) this.onHardDrop();
        break;
      case 'c':
      case 'Shift':
        event.preventDefault();
        if (!event.repeat) this.onHold();
        break;
      case 'p':
      case 'Escape':
        event.preventDefault();
        if (!event.repeat) this.onPause();
        break;
      case 'Enter':
        event.preventDefault();
        if (!event.repeat) this.onStart();
        break;
      default:
        break;
    }
  }

  handleKeyUp(event) {
    if (event.key === 'ArrowLeft' || event.key === 'a') {
      if (this.repeatDir === -1) this.repeatDir = 0;
    } else if (event.key === 'ArrowRight' || event.key === 'd') {
      if (this.repeatDir === 1) this.repeatDir = 0;
    } else if (event.key === 'ArrowDown' || event.key === 's') {
      this.onSoftDrop(false);
    }
  }
}
