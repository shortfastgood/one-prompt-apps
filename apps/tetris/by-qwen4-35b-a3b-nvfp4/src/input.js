// Keyboard input mapping with repeat control for movement keys.

const HANDLED = new Set([
  'ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp',
  'Space', 'KeyZ', 'KeyX', 'KeyC', 'KeyP', 'Escape', 'Enter', 'ShiftLeft', 'ShiftRight',
]);

const REPEAT = { ArrowLeft: 'moveLeft', ArrowRight: 'moveRight', ArrowDown: 'softDrop' };

export function bindInput(game, actions) {
  let repeatTimer = null;

  function stopRepeat() {
    if (repeatTimer) {
      clearInterval(repeatTimer);
      repeatTimer = null;
    }
  }

  window.addEventListener('keydown', (event) => {
    if (!HANDLED.has(event.code)) return;
    event.preventDefault();

    switch (event.code) {
      case 'ArrowLeft': actions.move(-1); break;
      case 'ArrowRight': actions.move(1); break;
      case 'ArrowDown': actions.softDrop(); break;
      case 'ArrowUp':
      case 'KeyX': actions.rotate(1); break;
      case 'KeyZ': actions.rotate(-1); break;
      case 'Space': actions.hardDrop(); break;
      case 'KeyC':
      case 'ShiftLeft':
      case 'ShiftRight': actions.hold(); break;
      case 'KeyP':
      case 'Escape': actions.pause(); break;
      case 'Enter': actions.start(); break;
    }

    // Controlled repeat for held movement keys (not for drop/rotate/hold).
    if (REPEAT[event.code] && !event.repeat) {
      stopRepeat();
      const action = REPEAT[event.code];
      repeatTimer = setInterval(() => {
        if (action === 'moveLeft') actions.move(-1);
        else if (action === 'moveRight') actions.move(1);
        else if (action === 'softDrop') actions.softDrop();
      }, 70);
    }
  });

  window.addEventListener('keyup', (event) => {
    if (REPEAT[event.code]) stopRepeat();
  });

  window.addEventListener('blur', stopRepeat);

  return { destroy: stopRepeat };
}