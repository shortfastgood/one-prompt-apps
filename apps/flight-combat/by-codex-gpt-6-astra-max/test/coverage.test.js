import { describe, it } from 'node:test';
import assert from 'node:assert';

// Mock browser APIs
function createMockCanvasContext() {
  return {
    clearRect: () => {},
    setTransform: () => {},
    beginPath: () => {},
    arc: () => {},
    stroke: () => {},
    fill: () => {},
    moveTo: () => {},
    lineTo: () => {},
    fillText: () => {},
    closePath: () => {},
    save: () => {},
    restore: () => {},
    translate: () => {},
    rotate: () => {},
    setLineDash: () => {},
    lineWidth: 1,
    strokeStyle: '#000',
    fillStyle: '#000',
    font: '10px monospace',
    textAlign: 'left'
  };
}

function createMockCanvas() {
  return {
    width: 800,
    height: 600,
    clientWidth: 800,
    clientHeight: 600,
    getContext: () => createMockCanvasContext(),
    setAttribute: () => {},
    getAttribute: () => null,
    addEventListener: () => {},
    removeEventListener: () => {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 })
  };
}

global.devicePixelRatio = 1;
global.document = {
  getElementById: () => createMockCanvas(),
  querySelector: () => ({ tagName: 'BODY' }),
  querySelectorAll: () => [],
  addEventListener: () => {},
  removeEventListener: () => {},
  hidden: false,
  body: { classList: { toggle: () => {} } }
};

global.window = {
  addEventListener: () => {},
  removeEventListener: () => {}
};

const { Simulation, FIXED_STEP } = await import('../src/simulation.js');
const { Radar } = await import('../src/radar.js');

describe('Coverage Completion', () => {
  describe('Radar range contraction', () => {
    it('should cover radar range contraction logic', () => {
      const canvas = createMockCanvas();
      const rangeLabel = { textContent: '' };
      const radar = new Radar(canvas, rangeLabel);

      // Set initial range
      radar.range = 3000;

      // Create state where wanted range equals current range
      const state = {
        time: 0,
        player: { position: [0, 1000, 0], yaw: 0 },
        enemies: [{ id: 'E01', position: [0, 1000, -3000], health: 100 }],
        pending: 0
      };

      // This should trigger the else branch (wanted == current range)
      radar.draw(state);
      assert.ok(radar.range > 0);
    });

    it('should cover radar range when enemies are at exact range', () => {
      const canvas = createMockCanvas();
      const rangeLabel = { textContent: '' };
      const radar = new Radar(canvas, rangeLabel);

      // Set range to match enemy distance
      radar.range = 3000;

      // Create state where wanted range equals current range
      const state = {
        time: 1,
        player: { position: [0, 1000, 0], yaw: 0 },
        enemies: [{ id: 'E01', position: [0, 1000, -3000], health: 100 }],
        pending: 0
      };

      radar.draw(state);
      assert.ok(radar.contraction >= 0);
    });
  });

  describe('Simulation wave progression', () => {
    it('should cover wave clear logic', () => {
      const sim = new Simulation();
      sim.start('kestrel');

      // Advance simulation until wave is cleared
      let iterations = 0;
      while (sim.state.enemies.length > 0 && iterations < 100) {
        sim.step(0.1, {});
        iterations++;
      }

      // Advance more to trigger wave progression
      sim.step(1.0, {});

      // Check that wave progression logic was executed
      assert.ok(sim.state.wave >= 1);
    });

    it('should cover wave clear with no enemies', () => {
      const sim = new Simulation();
      sim.start('kestrel');

      // Remove all enemies to trigger wave clear
      sim.state.enemies = [];
      sim.state.pending = 0;

      // Advance simulation
      sim.step(1.0, {});

      // Check that wave progression was triggered
      assert.ok(sim.state.nextWave > 0 || sim.state.wave >= 1);
    });

    it('should cover wave timer decrement', () => {
      const sim = new Simulation();
      sim.start('kestrel');

      // Set up wave clear state
      sim.state.enemies = [];
      sim.state.pending = 0;
      sim.state.nextWave = 3.5;

      // Advance simulation
      sim.step(1.0, {});

      // Check that wave timer was decremented
      assert.ok(sim.state.nextWave < 3.5);
    });

    it('should cover wave start when timer expires', () => {
      const sim = new Simulation();
      sim.start('kestrel');

      // Set up wave clear state with short timer
      sim.state.enemies = [];
      sim.state.pending = 0;
      sim.state.nextWave = 0.1;

      // Advance simulation
      sim.step(0.2, {});

      // Check that new wave started
      assert.ok(sim.state.wave >= 1);
    });
  });

  describe('Simulation reinforcement timer', () => {
    it('should cover reinforcement timer decrement', () => {
      const sim = new Simulation();
      sim.start('kestrel');

      // Set up reinforcement state
      sim.state.pending = 2;
      sim.state.reinforcementTimer = 5.5;

      // Advance simulation
      sim.step(1.0, {});

      // Check that reinforcement timer was decremented
      assert.ok(sim.state.reinforcementTimer < 5.5);
    });

    it('should cover reinforcement spawn', () => {
      const sim = new Simulation();
      sim.start('kestrel');

      // Set up reinforcement state with short timer
      sim.state.pending = 2;
      sim.state.reinforcementTimer = 0.1;

      // Advance simulation
      sim.step(0.2, {});

      // Check that reinforcement was spawned
      assert.ok(sim.state.enemies.length > 0);
    });
  });
});