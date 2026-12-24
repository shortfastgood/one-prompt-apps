const KEY_ACTIONS = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowDown: 'softDrop',
  ArrowUp: 'rotateRight', KeyX: 'rotateRight', KeyZ: 'rotateLeft',
  KeyC: 'hold', ShiftLeft: 'hold', ShiftRight: 'hold', Space: 'hardDrop',
  KeyP: 'pause', Escape: 'pause', Enter: 'play',
};

const REPEATING = new Set(['left', 'right', 'softDrop']);

export function installInput(perform, canPlay) {
  const held = new Map();
  const keyDown = new Set();

  function press(source, action) {
    perform(action);
    if (REPEATING.has(action) && canPlay()) {
      held.set(source, { action, time: 0, next: action === 'softDrop' ? 35 : 160 });
    }
  }

  document.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const action = KEY_ACTIONS[event.code];
    if (!action || event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
    // Preserve native button/link activation when navigating with Tab.
    if (['Space', 'Enter'].includes(event.code) && event.target.closest('button, a, summary')) return;
    event.preventDefault();
    if (event.repeat || keyDown.has(event.code)) return;
    keyDown.add(event.code);
    press(event.code, action);
  });

  document.addEventListener('keyup', event => {
    held.delete(event.code);
    keyDown.delete(event.code);
  });

  document.querySelectorAll('[data-action]').forEach(button => {
    button.addEventListener('pointerdown', event => {
      if (event.button !== 0) return;
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      press(`pointer-${event.pointerId}`, button.dataset.action);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      button.addEventListener(type, event => held.delete(`pointer-${event.pointerId}`));
    }
    // A keyboard or assistive-technology click has no preceding pointer press.
    button.addEventListener('click', event => {
      if (event.detail === 0) perform(button.dataset.action);
    });
  });

  return {
    clear() {
      held.clear();
      keyDown.clear();
    },
    update(milliseconds) {
      if (!canPlay()) return;
      const horizontal = [...held.values()].filter(key => key.action !== 'softDrop').at(-1);
      for (const key of held.values()) {
        if (key.action !== 'softDrop' && key !== horizontal) continue;
        key.time += milliseconds;
        while (key.time >= key.next) {
          perform(key.action);
          key.next += key.action === 'softDrop' ? 35 : 45;
        }
      }
    },
  };
}
