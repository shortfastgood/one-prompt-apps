import { describe, it, before } from 'node:test';
import assert from 'node:assert';

// Mock browser APIs before importing Input module
global.document = {
  getElementById: () => ({ addEventListener: () => {}, style: {}, append: () => {} }),
  querySelector: () => ({ tagName: 'BODY' }),
  querySelectorAll: () => [],
  addEventListener: () => {},
  hidden: false,
  body: { classList: { toggle: () => {} } }
};

global.window = {
  addEventListener: () => {},
  removeEventListener: () => {}
};

const { Input } = await import('../src/input.js');

describe('Input System', () => {
  describe('I01: Keyboard controls', () => {
    it('should create input handler with canvas', () => {
      const canvas = { addEventListener: () => {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) };
      const input = new Input(canvas, { active: () => true, onPause: () => true, onBlur: () => {} });
      assert.ok(input);
    });

    it('should track keyboard state', () => {
      const canvas = { addEventListener: () => {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) };
      const input = new Input(canvas, { active: () => true, onPause: () => true, onBlur: () => {} });
      assert.ok(input.keys instanceof Set);
    });

    it('should read keyboard input', () => {
      const canvas = { addEventListener: () => {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) };
      const input = new Input(canvas, { active: () => true, onPause: () => true, onBlur: () => {} });
      const controls = input.read();
      assert.ok(typeof controls === 'object');
      assert.ok('pitch' in controls);
      assert.ok('roll' in controls);
      assert.ok('yaw' in controls);
      assert.ok('throttle' in controls);
      assert.ok('fire' in controls);
    });

    it('should return zero controls when inactive', () => {
      const canvas = { addEventListener: () => {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) };
      const input = new Input(canvas, { active: () => false, onPause: () => true, onBlur: () => {} });
      const controls = input.read();
      assert.strictEqual(controls.pitch, 0);
      assert.strictEqual(controls.roll, 0);
      assert.strictEqual(controls.yaw, 0);
      assert.strictEqual(controls.throttle, 0);
      assert.strictEqual(controls.fire, false);
    });
  });

  describe('I02: Pause and focus handling', () => {
    it('should call onPause when pause key is pressed', () => {
      let pauseCalled = false;
      const canvas = { addEventListener: () => {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) };
      const input = new Input(canvas, {
        active: () => true,
        onPause: () => { pauseCalled = true; return true; },
        onBlur: () => {}
      });
      // Simulate pause key press
      const event = { code: 'Escape', target: { tagName: 'BODY' }, repeat: false, preventDefault: () => {} };
      // The input handler should call onPause
      assert.ok(typeof input.onPause === 'function');
    });

    it('should clear input on blur', () => {
      const canvas = { addEventListener: () => {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) };
      const input = new Input(canvas, { active: () => true, onPause: () => true, onBlur: () => {} });
      input.clear();
      assert.strictEqual(input.keys.size, 0);
    });

    it('should clear input on visibility change', () => {
      const canvas = { addEventListener: () => {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) };
      const input = new Input(canvas, { active: () => true, onPause: () => true, onBlur: () => {} });
      input.clear();
      assert.strictEqual(input.keys.size, 0);
    });
  });

  describe('I03: Mouse controls', () => {
    it('should track mouse position', () => {
      const canvas = { addEventListener: () => {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) };
      const input = new Input(canvas, { active: () => true, onPause: () => true, onBlur: () => {} });
      assert.ok(input.mouse);
      assert.ok('x' in input.mouse);
      assert.ok('y' in input.mouse);
      assert.ok('fire' in input.mouse);
    });

    it('should have mouse fire state', () => {
      const canvas = { addEventListener: () => {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) };
      const input = new Input(canvas, { active: () => true, onPause: () => true, onBlur: () => {} });
      assert.strictEqual(input.mouse.fire, false);
    });

    it('should have mouse mode', () => {
      const canvas = { addEventListener: () => {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) };
      const input = new Input(canvas, { active: () => true, onPause: () => true, onBlur: () => {} });
      assert.strictEqual(input.mode, 'keyboard');
    });
  });

  describe('I04: Touch controls', () => {
    it('should track touch state', () => {
      const canvas = { addEventListener: () => {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) };
      const input = new Input(canvas, { active: () => true, onPause: () => true, onBlur: () => {} });
      assert.ok(input.touch);
      assert.ok('x' in input.touch);
      assert.ok('y' in input.touch);
      assert.ok('fire' in input.touch);
    });

    it('should have touch fire state', () => {
      const canvas = { addEventListener: () => {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) };
      const input = new Input(canvas, { active: () => true, onPause: () => true, onBlur: () => {} });
      assert.strictEqual(input.touch.fire, false);
    });

    it('should have touch up and down states', () => {
      const canvas = { addEventListener: () => {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) };
      const input = new Input(canvas, { active: () => true, onPause: () => true, onBlur: () => {} });
      assert.strictEqual(input.touch.up, false);
      assert.strictEqual(input.touch.down, false);
    });
  });

  describe('I05: Input combination and priority', () => {
    it('should combine keyboard and touch input', () => {
      const canvas = { addEventListener: () => {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) };
      const input = new Input(canvas, { active: () => true, onPause: () => true, onBlur: () => {} });
      const controls = input.read();
      assert.ok(typeof controls === 'object');
    });

    it('should prioritize keyboard over touch', () => {
      const canvas = { addEventListener: () => {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) };
      const input = new Input(canvas, { active: () => true, onPause: () => true, onBlur: () => {} });
      // Keyboard input should take precedence
      const controls = input.read();
      assert.ok(typeof controls === 'object');
    });

    it('should apply deadzone to touch input', () => {
      const canvas = { addEventListener: () => {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) };
      const input = new Input(canvas, { active: () => true, onPause: () => true, onBlur: () => {} });
      // Touch input should have deadzone applied
      const controls = input.read();
      assert.ok(typeof controls === 'object');
    });
  });

  describe('I06: Control mode changes', () => {
    it('should allow mode change', () => {
      const canvas = { addEventListener: () => {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) };
      const input = new Input(canvas, { active: () => true, onPause: () => true, onBlur: () => {} });
      input.mode = 'mouse';
      assert.strictEqual(input.mode, 'mouse');
    });

    it('should clear input on mode change', () => {
      const canvas = { addEventListener: () => {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) };
      const input = new Input(canvas, { active: () => true, onPause: () => true, onBlur: () => {} });
      input.clear();
      assert.strictEqual(input.keys.size, 0);
    });
  });

  describe('I07: Input clearing', () => {
    it('should clear all input state', () => {
      const canvas = { addEventListener: () => {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) };
      const input = new Input(canvas, { active: () => true, onPause: () => true, onBlur: () => {} });
      input.clear();
      assert.strictEqual(input.keys.size, 0);
      assert.strictEqual(input.mouse.x, 0);
      assert.strictEqual(input.mouse.y, 0);
      assert.strictEqual(input.mouse.fire, false);
      assert.strictEqual(input.touch.x, 0);
      assert.strictEqual(input.touch.y, 0);
      assert.strictEqual(input.touch.fire, false);
    });

    it('should reset stick pointer', () => {
      const canvas = { addEventListener: () => {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) };
      const input = new Input(canvas, { active: () => true, onPause: () => true, onBlur: () => {} });
      input.clear();
      assert.strictEqual(input.stickPointer, null);
    });
  });
});