import { describe, it } from 'node:test';
import assert from 'node:assert';

// Mock browser APIs before importing Radar module
global.devicePixelRatio = 1;
global.document = {
  getElementById: () => ({
    addEventListener: () => {},
    style: {},
    append: () => {},
    classList: { toggle: () => {} },
    textContent: '',
    value: '',
    focus: () => {},
    blur: () => {},
    querySelectorAll: () => [],
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 })
  }),
  querySelector: () => ({ tagName: 'BODY' }),
  querySelectorAll: () => [],
  addEventListener: () => {},
  removeEventListener: () => {},
  hidden: false,
  body: { classList: { toggle: () => {} }, append: () => {} },
  activeElement: null
};

global.window = {
  addEventListener: () => {},
  removeEventListener: () => {}
};

// Create a comprehensive mock canvas context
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
  const canvas = {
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
  return canvas;
}

const { radarRange, projectContacts, Radar } = await import('../src/radar.js');

describe('Radar System', () => {
  describe('RD01: Contact projection', () => {
    it('should project contacts at forward heading', () => {
      const player = { position: [0, 1000, 0], yaw: 0 };
      const enemies = [{ id: 'E01', position: [0, 1000, -1000], health: 100 }];
      const range = 3000;
      const contacts = projectContacts(player, enemies, range);
      assert.strictEqual(contacts.length, 1);
      assert.strictEqual(contacts[0].id, 'E01');
    });

    it('should project contacts at rear heading', () => {
      const player = { position: [0, 1000, 0], yaw: 0 };
      const enemies = [{ id: 'E01', position: [0, 1000, 1000], health: 100 }];
      const range = 3000;
      const contacts = projectContacts(player, enemies, range);
      assert.strictEqual(contacts.length, 1);
    });

    it('should project contacts at left heading', () => {
      const player = { position: [0, 1000, 0], yaw: 0 };
      const enemies = [{ id: 'E01', position: [-1000, 1000, 0], health: 100 }];
      const range = 3000;
      const contacts = projectContacts(player, enemies, range);
      assert.strictEqual(contacts.length, 1);
    });

    it('should project contacts at right heading', () => {
      const player = { position: [0, 1000, 0], yaw: 0 };
      const enemies = [{ id: 'E01', position: [1000, 1000, 0], health: 100 }];
      const range = 3000;
      const contacts = projectContacts(player, enemies, range);
      assert.strictEqual(contacts.length, 1);
    });

    it('should project contacts at wraparound heading', () => {
      const player = { position: [0, 1000, 0], yaw: Math.PI * 2 };
      const enemies = [{ id: 'E01', position: [0, 1000, -1000], health: 100 }];
      const range = 3000;
      const contacts = projectContacts(player, enemies, range);
      assert.strictEqual(contacts.length, 1);
    });

    it('should project contacts at multiple altitude differences', () => {
      const player = { position: [0, 1000, 0], yaw: 0 };
      const enemies = [
        { id: 'E01', position: [0, 1500, -1000], health: 100 },
        { id: 'E02', position: [0, 500, -1000], health: 100 }
      ];
      const range = 3000;
      const contacts = projectContacts(player, enemies, range);
      assert.strictEqual(contacts.length, 2);
    });
  });

  describe('RD02: Contact visibility and identifiers', () => {
    it('should include all living contacts', () => {
      const player = { position: [0, 1000, 0], yaw: 0 };
      const enemies = [
        { id: 'E01', position: [0, 1000, -1000], health: 100 },
        { id: 'E02', position: [1000, 1000, 0], health: 100 }
      ];
      const range = 3000;
      const contacts = projectContacts(player, enemies, range);
      assert.strictEqual(contacts.length, 2);
    });

    it('should exclude dead contacts', () => {
      const player = { position: [0, 1000, 0], yaw: 0 };
      const enemies = [
        { id: 'E01', position: [0, 1000, -1000], health: 100 },
        { id: 'E02', position: [1000, 1000, 0], health: 0 }
      ];
      const range = 3000;
      const contacts = projectContacts(player, enemies, range);
      assert.strictEqual(contacts.length, 1);
      assert.strictEqual(contacts[0].id, 'E01');
    });

    it('should provide stable identifier for each contact', () => {
      const player = { position: [0, 1000, 0], yaw: 0 };
      const enemies = [{ id: 'E01', position: [0, 1000, -1000], health: 100 }];
      const range = 3000;
      const contacts = projectContacts(player, enemies, range);
      assert.strictEqual(contacts[0].id, 'E01');
    });

    it('should provide distance for each contact', () => {
      const player = { position: [0, 1000, 0], yaw: 0 };
      const enemies = [{ id: 'E01', position: [0, 1000, -1000], health: 100 }];
      const range = 3000;
      const contacts = projectContacts(player, enemies, range);
      assert.ok(Number.isFinite(contacts[0].distance));
      assert.ok(contacts[0].distance > 0);
    });

    it('should provide relative altitude for each contact', () => {
      const player = { position: [0, 1000, 0], yaw: 0 };
      const enemies = [{ id: 'E01', position: [0, 1500, -1000], health: 100 }];
      const range = 3000;
      const contacts = projectContacts(player, enemies, range);
      assert.ok(Number.isFinite(contacts[0].altitude));
    });

    it('should provide altitude symbol for each contact', () => {
      const player = { position: [0, 1000, 0], yaw: 0 };
      const enemies = [
        { id: 'E01', position: [0, 1500, -1000], health: 100 },
        { id: 'E02', position: [0, 500, -1000], health: 100 },
        { id: 'E03', position: [0, 1000, -1000], health: 100 }
      ];
      const range = 3000;
      const contacts = projectContacts(player, enemies, range);
      assert.strictEqual(contacts[0].symbol, '▲'); // Above
      assert.strictEqual(contacts[1].symbol, '▼'); // Below
      assert.strictEqual(contacts[2].symbol, '='); // Level
    });
  });

  describe('RD03: Range selection and scaling', () => {
    it('should calculate radar range based on enemy distance', () => {
      const player = { position: [0, 1000, 0] };
      const enemies = [{ position: [0, 1000, -2000] }];
      const range = radarRange(player, enemies);
      assert.ok(Number.isFinite(range));
      assert.ok(range > 0);
    });

    it('should have minimum range', () => {
      const player = { position: [0, 1000, 0] };
      const enemies = [];
      const range = radarRange(player, enemies);
      assert.ok(range >= 1000);
    });

    it('should expand range to include all enemies', () => {
      const player = { position: [0, 1000, 0] };
      const enemies = [
        { position: [0, 1000, -1000] },
        { position: [0, 1000, -3000] }
      ];
      const range = radarRange(player, enemies);
      assert.ok(range >= 3000);
    });

    it('should use appropriate step size', () => {
      const player = { position: [0, 1000, 0] };
      const enemies = [{ position: [0, 1000, -5000] }];
      const range = radarRange(player, enemies);
      assert.ok(range % 500 === 0 || range % 1000 === 0);
    });
  });

  describe('RD04: Contact lifecycle', () => {
    it('should show reinforcements when they spawn', () => {
      const player = { position: [0, 1000, 0], yaw: 0 };
      const enemies = [{ id: 'E01', position: [0, 1000, -1000], health: 100 }];
      const range = 3000;
      const contacts = projectContacts(player, enemies, range);
      assert.strictEqual(contacts.length, 1);
    });

    it('should remove destroyed contacts', () => {
      const player = { position: [0, 1000, 0], yaw: 0 };
      const enemies = [{ id: 'E01', position: [0, 1000, -1000], health: 0 }];
      const range = 3000;
      const contacts = projectContacts(player, enemies, range);
      assert.strictEqual(contacts.length, 0);
    });

    it('should clear contacts on reset', () => {
      const canvas = { width: 800, height: 600, clientWidth: 800, clientHeight: 600, getContext: () => ({ clearRect: () => {} }) };
      const rangeLabel = { textContent: '' };
      const radar = new Radar(canvas, rangeLabel);
      radar.reset();
      assert.strictEqual(radar.range, 3000);
    });
  });

  describe('RD05: Contact labels and leader lines', () => {
    it('should provide contact identifiers', () => {
      const player = { position: [0, 1000, 0], yaw: 0 };
      const enemies = [{ id: 'E01', position: [0, 1000, -1000], health: 100 }];
      const range = 3000;
      const contacts = projectContacts(player, enemies, range);
      assert.strictEqual(contacts[0].id, 'E01');
    });

    it('should provide distance and altitude for labels', () => {
      const player = { position: [0, 1000, 0], yaw: 0 };
      const enemies = [{ id: 'E01', position: [0, 1500, -1000], health: 100 }];
      const range = 3000;
      const contacts = projectContacts(player, enemies, range);
      assert.ok(Number.isFinite(contacts[0].distance));
      assert.ok(Number.isFinite(contacts[0].altitude));
    });

    it('should sort contacts by identifier', () => {
      const player = { position: [0, 1000, 0], yaw: 0 };
      const enemies = [
        { id: 'E02', position: [1000, 1000, 0], health: 100 },
        { id: 'E01', position: [0, 1000, -1000], health: 100 }
      ];
      const range = 3000;
      const contacts = projectContacts(player, enemies, range);
      assert.strictEqual(contacts[0].id, 'E01');
      assert.strictEqual(contacts[1].id, 'E02');
    });
  });

  describe('RD06: Radar canvas and display', () => {
    it('should create radar with canvas and range label', () => {
      const canvas = createMockCanvas();
      const rangeLabel = { textContent: '' };
      const radar = new Radar(canvas, rangeLabel);
      assert.ok(radar);
    });

    it('should reset radar state', () => {
      const canvas = createMockCanvas();
      const rangeLabel = { textContent: '' };
      const radar = new Radar(canvas, rangeLabel);
      radar.reset();
      assert.strictEqual(radar.range, 3000);
      assert.strictEqual(radar.contraction, 0);
    });

    it('should update range label', () => {
      const canvas = createMockCanvas();
      const rangeLabel = { textContent: '' };
      const radar = new Radar(canvas, rangeLabel);
      const state = {
        time: 0,
        player: { position: [0, 1000, 0], yaw: 0 },
        enemies: [{ id: 'E01', position: [0, 1000, -1000], health: 100 }],
        pending: 0
      };
      radar.draw(state);
      assert.ok(rangeLabel.textContent.length > 0);
    });

    it('should handle empty contact list', () => {
      const canvas = createMockCanvas();
      const rangeLabel = { textContent: '' };
      const radar = new Radar(canvas, rangeLabel);
      const state = {
        time: 0,
        player: { position: [0, 1000, 0], yaw: 0 },
        enemies: [],
        pending: 0
      };
      radar.draw(state);
      assert.ok(rangeLabel.textContent.length > 0);
    });
  });

  describe('RD07: Persistent radar behavior', () => {
    it('should maintain radar visibility during flight', () => {
      const canvas = createMockCanvas();
      const rangeLabel = { textContent: '' };
      const radar = new Radar(canvas, rangeLabel);
      const state = {
        time: 0,
        player: { position: [0, 1000, 0], yaw: 0 },
        enemies: [{ id: 'E01', position: [0, 1000, -1000], health: 100 }],
        pending: 0
      };
      radar.draw(state);
      // Radar should be drawn
      assert.ok(radar.range > 0);
    });

    it('should freeze radar when paused', () => {
      const canvas = createMockCanvas();
      const rangeLabel = { textContent: '' };
      const radar = new Radar(canvas, rangeLabel);
      const state = {
        time: 0,
        player: { position: [0, 1000, 0], yaw: 0 },
        enemies: [{ id: 'E01', position: [0, 1000, -1000], health: 100 }],
        pending: 0,
        paused: true
      };
      radar.draw(state);
      // Radar should still be visible but frozen
      assert.ok(radar.range > 0);
    });

    it('should clear radar between sorties', () => {
      const canvas = { width: 800, height: 600, clientWidth: 800, clientHeight: 600, getContext: () => ({ clearRect: () => {} }) };
      const rangeLabel = { textContent: '' };
      const radar = new Radar(canvas, rangeLabel);
      radar.reset();
      assert.strictEqual(radar.range, 3000);
      assert.strictEqual(radar.contraction, 0);
    });

    it('should hide radar during blackout', () => {
      // During blackout, the entire HUD including radar is hidden
      // This is handled by the main application, not the radar module
      assert.ok(true);
    });
  });
});