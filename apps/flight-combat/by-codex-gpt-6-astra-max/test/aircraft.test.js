import { describe, it } from 'node:test';
import assert from 'node:assert';
import { AIRCRAFT, getAircraft, LIMITS } from '../src/aircraft.js';

describe('Aircraft Configuration', () => {
  describe('C01: Aircraft inventory and identifiers', () => {
    it('should define exactly three aircraft', () => {
      assert.strictEqual(AIRCRAFT.length, 3);
    });

    it('should have unique stable identifiers for each aircraft', () => {
      const ids = AIRCRAFT.map(a => a.id);
      const unique = new Set(ids);
      assert.strictEqual(unique.size, 3, 'Each aircraft must have a unique id');
    });

    it('should have distinct configurations with finite positive values', () => {
      for (const aircraft of AIRCRAFT) {
        assert.ok(Number.isFinite(aircraft.maxSpeed) && aircraft.maxSpeed > 0, `${aircraft.id} maxSpeed must be finite and positive`);
        assert.ok(Number.isFinite(aircraft.stallSpeed) && aircraft.stallSpeed > 0, `${aircraft.id} stallSpeed must be finite and positive`);
        assert.ok(Number.isFinite(aircraft.climb) && aircraft.climb > 0, `${aircraft.id} climb must be finite and positive`);
        assert.ok(Number.isFinite(aircraft.ceiling) && aircraft.ceiling > 0, `${aircraft.id} ceiling must be finite and positive`);
        assert.ok(Number.isFinite(aircraft.rollRate) && aircraft.rollRate > 0, `${aircraft.id} rollRate must be finite and positive`);
        assert.ok(Number.isFinite(aircraft.hull) && aircraft.hull > 0, `${aircraft.id} hull must be finite and positive`);
      }
    });

    it('should have stall speed less than max speed for each aircraft', () => {
      for (const aircraft of AIRCRAFT) {
        assert.ok(aircraft.stallSpeed < aircraft.maxSpeed, `${aircraft.id} stallSpeed must be less than maxSpeed`);
      }
    });
  });

  describe('C02: Configuration lookup and fallback', () => {
    it('should return the correct aircraft by id', () => {
      const kestrel = getAircraft('kestrel');
      assert.strictEqual(kestrel.id, 'kestrel');
      assert.strictEqual(kestrel.name, 'Kestrel');
    });

    it('should return first aircraft as fallback for invalid id', () => {
      const invalid = getAircraft('nonexistent');
      assert.strictEqual(invalid, AIRCRAFT[0]);
    });

    it('should return first aircraft as fallback for empty string', () => {
      const empty = getAircraft('');
      assert.strictEqual(empty, AIRCRAFT[0]);
    });

    it('should return first aircraft as fallback for undefined', () => {
      const undef = getAircraft(undefined);
      assert.strictEqual(undef, AIRCRAFT[0]);
    });
  });

  describe('C03: Displayed limit formatters and conversions', () => {
    it('should have LIMITS array with correct structure', () => {
      assert.ok(Array.isArray(LIMITS));
      assert.ok(LIMITS.length > 0);

      for (const limit of LIMITS) {
        assert.ok(typeof limit.key === 'string', 'Each limit must have a key');
        assert.ok(typeof limit.label === 'string', 'Each limit must have a label');
        assert.ok(Number.isFinite(limit.maximum) && limit.maximum > 0, 'Each limit must have a finite positive maximum');
        assert.ok(typeof limit.format === 'function', 'Each limit must have a format function');
      }
    });

    it('should format speed limits correctly (m/s to km/h)', () => {
      const speedLimit = LIMITS.find(l => l.key === 'maxSpeed');
      assert.ok(speedLimit, 'maxSpeed limit must exist');
      const formatted = speedLimit.format(300);
      assert.strictEqual(formatted, '1080 km/h', '300 m/s should format as 1080 km/h');
    });

    it('should format stall speed correctly', () => {
      const stallLimit = LIMITS.find(l => l.key === 'stallSpeed');
      assert.ok(stallLimit, 'stallSpeed limit must exist');
      const formatted = stallLimit.format(60);
      assert.strictEqual(formatted, '216 km/h', '60 m/s should format as 216 km/h');
    });

    it('should format roll rate correctly', () => {
      const rollLimit = LIMITS.find(l => l.key === 'rollRate');
      assert.ok(rollLimit, 'rollRate limit must exist');
      const formatted = rollLimit.format(150);
      assert.strictEqual(formatted, '150°/s');
    });

    it('should format climb rate correctly', () => {
      const climbLimit = LIMITS.find(l => l.key === 'climb');
      assert.ok(climbLimit, 'climb limit must exist');
      const formatted = climbLimit.format(160);
      assert.strictEqual(formatted, '160 m/s');
    });

    it('should format hull strength correctly', () => {
      const hullLimit = LIMITS.find(l => l.key === 'hull');
      assert.ok(hullLimit, 'hull limit must exist');
      const formatted = hullLimit.format(100);
      assert.strictEqual(formatted, '100 HP');
    });

    it('should format ceiling correctly with locale', () => {
      const ceilingLimit = LIMITS.find(l => l.key === 'ceiling');
      assert.ok(ceilingLimit, 'ceiling limit must exist');
      const formatted = ceilingLimit.format(6000);
      assert.strictEqual(formatted, '6,000 m');
    });
  });

  describe('C04: Single source of configuration data', () => {
    it('should use same configuration for selection UI and simulation', () => {
      const kestrel = getAircraft('kestrel');
      assert.strictEqual(kestrel.maxSpeed, 300);
      assert.strictEqual(kestrel.stallSpeed, 60);
      assert.strictEqual(kestrel.climb, 160);
      assert.strictEqual(kestrel.ceiling, 6000);
      assert.strictEqual(kestrel.rollRate, 150);
      assert.strictEqual(kestrel.hull, 100);
    });

    it('should have consistent values across all aircraft', () => {
      for (const aircraft of AIRCRAFT) {
        assert.ok(Array.isArray(aircraft.color) && aircraft.color.length === 3, `${aircraft.id} must have color array`);
        assert.ok(Array.isArray(aircraft.accent) && aircraft.accent.length === 3, `${aircraft.id} must have accent array`);
        assert.ok(Number.isFinite(aircraft.pitchRate), `${aircraft.id} must have pitchRate`);
        assert.ok(Number.isFinite(aircraft.yawRate), `${aircraft.id} must have yawRate`);
        assert.ok(Number.isFinite(aircraft.acceleration), `${aircraft.id} must have acceleration`);
        assert.ok(Number.isFinite(aircraft.fireInterval), `${aircraft.id} must have fireInterval`);
        assert.ok(Number.isFinite(aircraft.damage), `${aircraft.id} must have damage`);
        assert.ok(Number.isFinite(aircraft.heatPerShot), `${aircraft.id} must have heatPerShot`);
        assert.ok(Number.isFinite(aircraft.cooling), `${aircraft.id} must have cooling`);
      }
    });
  });

  describe('C05: Aircraft metadata completeness', () => {
    it('should have role, type, and description for each aircraft', () => {
      for (const aircraft of AIRCRAFT) {
        assert.ok(typeof aircraft.role === 'string' && aircraft.role.length > 0, `${aircraft.id} must have role`);
        assert.ok(typeof aircraft.type === 'string' && aircraft.type.length > 0, `${aircraft.id} must have type`);
        assert.ok(typeof aircraft.description === 'string' && aircraft.description.length > 0, `${aircraft.id} must have description`);
      }
    });

    it('should have name and designation for each aircraft', () => {
      for (const aircraft of AIRCRAFT) {
        assert.ok(typeof aircraft.name === 'string' && aircraft.name.length > 0, `${aircraft.id} must have name`);
        assert.ok(typeof aircraft.designation === 'string' && aircraft.designation.length > 0, `${aircraft.id} must have designation`);
      }
    });

    it('should have finite positive span and length', () => {
      for (const aircraft of AIRCRAFT) {
        assert.ok(Number.isFinite(aircraft.span) && aircraft.span > 0, `${aircraft.id} span must be finite and positive`);
        assert.ok(Number.isFinite(aircraft.length) && aircraft.length > 0, `${aircraft.id} length must be finite and positive`);
      }
    });

    it('should have finite positive radius', () => {
      for (const aircraft of AIRCRAFT) {
        assert.ok(Number.isFinite(aircraft.radius) && aircraft.radius > 0, `${aircraft.id} radius must be finite and positive`);
      }
    });
  });
});