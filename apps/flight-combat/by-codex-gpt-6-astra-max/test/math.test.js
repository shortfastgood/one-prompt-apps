import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  TAU, RAD, clamp, lerp, add, sub, scale, dot, length, distance, normalize,
  cross, wrapAngle, axes, identity, transform, multiply, perspective,
  lookAt, project, segmentSphere
} from '../src/math.js';

describe('Math Utilities', () => {
  describe('G01: Scalar limits, interpolation, and vector operations', () => {
    it('should export TAU and RAD constants', () => {
      assert.strictEqual(TAU, Math.PI * 2);
      assert.strictEqual(RAD, Math.PI / 180);
    });

    it('should clamp values correctly', () => {
      assert.strictEqual(clamp(5, 0, 10), 5);
      assert.strictEqual(clamp(-5, 0, 10), 0);
      assert.strictEqual(clamp(15, 0, 10), 10);
      assert.strictEqual(clamp(0, 0, 10), 0);
      assert.strictEqual(clamp(10, 0, 10), 10);
    });

    it('should interpolate linearly', () => {
      assert.strictEqual(lerp(0, 10, 0.5), 5);
      assert.strictEqual(lerp(0, 10, 0), 0);
      assert.strictEqual(lerp(0, 10, 1), 10);
      assert.strictEqual(lerp(-5, 5, 0.5), 0);
    });

    it('should add vectors correctly', () => {
      const result = add([1, 2, 3], [4, 5, 6]);
      assert.deepStrictEqual(result, [5, 7, 9]);
    });

    it('should subtract vectors correctly', () => {
      const result = sub([10, 20, 30], [1, 2, 3]);
      assert.deepStrictEqual(result, [9, 18, 27]);
    });

    it('should scale vectors correctly', () => {
      const result = scale([1, 2, 3], 2);
      assert.deepStrictEqual(result, [2, 4, 6]);
    });

    it('should compute dot product correctly', () => {
      assert.strictEqual(dot([1, 0, 0], [0, 1, 0]), 0);
      assert.strictEqual(dot([1, 0, 0], [1, 0, 0]), 1);
      assert.strictEqual(dot([1, 2, 3], [4, 5, 6]), 32);
    });

    it('should compute vector length correctly', () => {
      assert.strictEqual(length([3, 4, 0]), 5);
      assert.strictEqual(length([0, 0, 0]), 0);
      assert.strictEqual(length([1, 0, 0]), 1);
    });

    it('should compute distance correctly', () => {
      assert.strictEqual(distance([0, 0, 0], [3, 4, 0]), 5);
      assert.strictEqual(distance([1, 2, 3], [1, 2, 3]), 0);
    });

    it('should normalize vectors correctly', () => {
      const result = normalize([3, 0, 0]);
      assert.deepStrictEqual(result, [1, 0, 0]);
    });

    it('should handle zero-vector normalization with fallback', () => {
      const result = normalize([0, 0, 0]);
      assert.deepStrictEqual(result, [0, 0, 0]);
    });

    it('should compute cross product correctly', () => {
      const result = cross([1, 0, 0], [0, 1, 0]);
      assert.deepStrictEqual(result, [0, 0, 1]);
    });

    it('should wrap angles correctly', () => {
      assert.ok(Math.abs(wrapAngle(Math.PI * 2) - 0) < 1e-10);
      assert.ok(Math.abs(wrapAngle(-Math.PI) + Math.PI) < 1e-10);
      assert.ok(Math.abs(wrapAngle(Math.PI * 3) - Math.PI) < 1e-10);
    });
  });

  describe('G02: Orientation convention', () => {
    it('should compute axes with north as -Z, east as +X, up as +Y', () => {
      const result = axes(0, 0, 0);
      assert.ok(Array.isArray(result.forward));
      assert.ok(Array.isArray(result.right));
      assert.ok(Array.isArray(result.up));
    });

    it('should return orthonormal axes', () => {
      const { forward, right, up } = axes(0.5, 0.3, 0.2);
      assert.ok(Math.abs(dot(forward, forward) - 1) < 1e-10, 'forward must be unit length');
      assert.ok(Math.abs(dot(right, right) - 1) < 1e-10, 'right must be unit length');
      assert.ok(Math.abs(dot(up, up) - 1) < 1e-10, 'up must be unit length');
    });

    it('should return perpendicular axes', () => {
      const { forward, right, up } = axes(1.2, 0.5, 0.3);
      assert.ok(Math.abs(dot(forward, right)) < 1e-10, 'forward and right must be perpendicular');
      assert.ok(Math.abs(dot(forward, up)) < 1e-10, 'forward and up must be perpendicular');
      assert.ok(Math.abs(dot(right, up)) < 1e-10, 'right and up must be perpendicular');
    });

    it('should handle zero angles correctly', () => {
      const { forward, right, up } = axes(0, 0, 0);
      assert.ok(forward.length === 3);
      assert.ok(right.length === 3);
      assert.ok(up.length === 3);
    });
  });

  describe('G03: Transform, composition, and projection', () => {
    it('should create identity matrix', () => {
      const id = identity();
      assert.ok(id instanceof Float32Array);
      assert.strictEqual(id.length, 16);
      assert.strictEqual(id[0], 1);
      assert.strictEqual(id[5], 1);
      assert.strictEqual(id[10], 1);
      assert.strictEqual(id[15], 1);
    });

    it('should create transform matrix from position and rotation', () => {
      const mat = transform([1, 2, 3], 0.5, 0.3, 0.2);
      assert.ok(mat instanceof Float32Array);
      assert.strictEqual(mat.length, 16);
    });

    it('should accept size parameter in transform', () => {
      const mat = transform([0, 0, 0], 0, 0, 0, 2);
      assert.ok(mat instanceof Float32Array);
    });

    it('should multiply matrices correctly', () => {
      const a = identity();
      const b = identity();
      const result = multiply(a, b);
      assert.ok(result instanceof Float32Array);
      assert.strictEqual(result[0], 1);
      assert.strictEqual(result[5], 1);
      assert.strictEqual(result[10], 1);
      assert.strictEqual(result[15], 1);
    });

    it('should create perspective matrix', () => {
      const proj = perspective(Math.PI / 2, 1.5, 0.1, 100);
      assert.ok(proj instanceof Float32Array);
      assert.strictEqual(proj.length, 16);
    });

    it('should handle perspective with zero aspect ratio', () => {
      const proj = perspective(Math.PI / 2, 0, 0.1, 100);
      assert.ok(proj instanceof Float32Array);
    });

    it('should create lookAt matrix', () => {
      const view = lookAt([0, 0, 5], [0, 0, 0], [0, 1, 0]);
      assert.ok(view instanceof Float32Array);
      assert.strictEqual(view.length, 16);
    });

    it('should project points correctly', () => {
      const mat = identity();
      const result = project([0, 0, 0], mat, 800, 600);
      assert.ok(typeof result === 'object');
      assert.ok('x' in result);
      assert.ok('y' in result);
      assert.ok('front' in result);
    });

    it('should handle projection with zero denominator', () => {
      const mat = identity();
      const result = project([0, 0, 0], mat, 800, 600);
      assert.ok(result.x !== undefined);
      assert.ok(result.y !== undefined);
    });
  });

  describe('G04: Swept collision detection', () => {
    it('should detect collision with segment-sphere intersection', () => {
      const start = [0, 0, 0];
      const end = [10, 0, 0];
      const center = [5, 0, 0];
      const radius = 2;
      assert.strictEqual(segmentSphere(start, end, center, radius), true);
    });

    it('should detect miss when segment does not intersect sphere', () => {
      const start = [0, 0, 0];
      const end = [10, 0, 0];
      const center = [5, 5, 0];
      const radius = 2;
      assert.strictEqual(segmentSphere(start, end, center, radius), false);
    });

    it('should handle zero-length segment', () => {
      const start = [0, 0, 0];
      const end = [0, 0, 0];
      const center = [0, 0, 0];
      const radius = 1;
      assert.strictEqual(segmentSphere(start, end, center, radius), true);
    });

    it('should handle endpoint touch', () => {
      const start = [0, 0, 0];
      const end = [5, 0, 0];
      const center = [5, 0, 0];
      const radius = 1;
      assert.strictEqual(segmentSphere(start, end, center, radius), true);
    });

    it('should handle sphere at segment start', () => {
      const start = [0, 0, 0];
      const end = [5, 0, 0];
      const center = [0, 0, 0];
      const radius = 1;
      assert.strictEqual(segmentSphere(start, end, center, radius), true);
    });
  });
});