import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  MeshBuilder, createAircraft, createPropeller, createTerrain,
  createWater, createClouds, createPrimitives, terrainHeight
} from '../src/geometry.js';

describe('Geometry and Mesh Building', () => {
  describe('G05: Mesh builder and primitive construction', () => {
    it('should create mesh builder with empty vertices and indices', () => {
      const builder = new MeshBuilder();
      assert.ok(Array.isArray(builder.vertices));
      assert.ok(Array.isArray(builder.indices));
      assert.strictEqual(builder.vertices.length, 0);
      assert.strictEqual(builder.indices.length, 0);
    });

    it('should add triangle to mesh', () => {
      const builder = new MeshBuilder();
      builder.triangle([0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 1]);
      assert.ok(builder.vertices.length > 0);
      assert.ok(builder.indices.length > 0);
    });

    it('should add quad to mesh', () => {
      const builder = new MeshBuilder();
      builder.quad([0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [1, 1, 1]);
      assert.ok(builder.vertices.length > 0);
      assert.ok(builder.indices.length > 0);
    });

    it('should build mesh with typed arrays', () => {
      const builder = new MeshBuilder();
      builder.triangle([0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 1]);
      const mesh = builder.build();
      assert.ok(mesh.vertices instanceof Float32Array);
      assert.ok(mesh.indices instanceof Uint32Array);
    });

    it('should have finite typed-array data', () => {
      const builder = new MeshBuilder();
      builder.triangle([0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 1]);
      const mesh = builder.build();
      for (let i = 0; i < mesh.vertices.length; i++) {
        assert.ok(Number.isFinite(mesh.vertices[i]), 'All vertex data must be finite');
      }
      for (let i = 0; i < mesh.indices.length; i++) {
        assert.ok(Number.isFinite(mesh.indices[i]), 'All index data must be finite');
      }
    });

    it('should have valid index ranges', () => {
      const builder = new MeshBuilder();
      builder.triangle([0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 1]);
      builder.quad([0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [1, 1, 1]);
      const mesh = builder.build();
      const vertexCount = mesh.vertices.length / 9;
      for (let i = 0; i < mesh.indices.length; i++) {
        assert.ok(mesh.indices[i] >= 0 && mesh.indices[i] < vertexCount, 'Index must be within vertex range');
      }
    });
  });

  describe('G06: Aircraft mesh construction', () => {
    it('should create mesh for kestrel aircraft', () => {
      const config = {
        id: 'kestrel',
        color: [0.66, 0.74, 0.77],
        accent: [0.91, 0.39, 0.19],
        span: 17.8,
        length: 21.2,
        maxSpeed: 300,
        stallSpeed: 60,
        climb: 160,
        ceiling: 6000,
        rollRate: 150,
        hull: 100,
        radius: 10
      };
      const mesh = createAircraft(config);
      assert.ok(mesh.vertices instanceof Float32Array);
      assert.ok(mesh.indices instanceof Uint32Array);
      assert.ok(mesh.vertices.length > 0, 'Kestrel mesh must have vertices');
      assert.ok(mesh.indices.length > 0, 'Kestrel mesh must have indices');
    });

    it('should create mesh for peregrine aircraft', () => {
      const config = {
        id: 'peregrine',
        color: [0.26, 0.40, 0.40],
        accent: [0.96, 0.70, 0.31],
        span: 17.4,
        length: 13.6,
        maxSpeed: 170,
        stallSpeed: 30,
        climb: 55,
        ceiling: 4000,
        rollRate: 105,
        hull: 85,
        radius: 9
      };
      const mesh = createAircraft(config);
      assert.ok(mesh.vertices instanceof Float32Array);
      assert.ok(mesh.indices instanceof Uint32Array);
      assert.ok(mesh.vertices.length > 0, 'Peregrine mesh must have vertices');
      assert.ok(mesh.indices.length > 0, 'Peregrine mesh must have indices');
    });

    it('should create mesh for bastion aircraft', () => {
      const config = {
        id: 'bastion',
        color: [0.46, 0.53, 0.52],
        accent: [0.73, 0.85, 0.48],
        span: 25.0,
        length: 19.4,
        maxSpeed: 210,
        stallSpeed: 45,
        climb: 75,
        ceiling: 4500,
        rollRate: 70,
        hull: 160,
        radius: 12
      };
      const mesh = createAircraft(config);
      assert.ok(mesh.vertices instanceof Float32Array);
      assert.ok(mesh.indices instanceof Uint32Array);
      assert.ok(mesh.vertices.length > 0, 'Bastion mesh must have vertices');
      assert.ok(mesh.indices.length > 0, 'Bastion mesh must have indices');
    });

    it('should create distinct geometry for each aircraft', () => {
      const kestrel = createAircraft({ id: 'kestrel', color: [1, 0, 0], accent: [0, 1, 0], span: 17.8, length: 21.2 });
      const peregrine = createAircraft({ id: 'peregrine', color: [0, 1, 0], accent: [1, 0, 0], span: 17.4, length: 13.6 });
      const bastion = createAircraft({ id: 'bastion', color: [0, 0, 1], accent: [1, 1, 0], span: 25.0, length: 19.4 });

      assert.notStrictEqual(kestrel.vertices.length, peregrine.vertices.length, 'Kestrel and Peregrine must have different vertex counts');
      assert.notStrictEqual(peregrine.vertices.length, bastion.vertices.length, 'Peregrine and Bastion must have different vertex counts');
    });

    it('should have finite vertex data for all aircraft', () => {
      const configs = [
        { id: 'kestrel', color: [1, 0, 0], accent: [0, 1, 0], span: 17.8, length: 21.2 },
        { id: 'peregrine', color: [0, 1, 0], accent: [1, 0, 0], span: 17.4, length: 13.6 },
        { id: 'bastion', color: [0, 0, 1], accent: [1, 1, 0], span: 25.0, length: 19.4 }
      ];

      for (const config of configs) {
        const mesh = createAircraft(config);
        for (let i = 0; i < mesh.vertices.length; i++) {
          assert.ok(Number.isFinite(mesh.vertices[i]), `${config.id} mesh must have finite vertices`);
        }
        for (let i = 0; i < mesh.indices.length; i++) {
          assert.ok(Number.isFinite(mesh.indices[i]), `${config.id} mesh must have finite indices`);
        }
      }
    });
  });

  describe('G07: Terrain and collision geometry', () => {
    it('should create terrain mesh with vertices and indices', () => {
      const mesh = createTerrain();
      assert.ok(mesh.vertices instanceof Float32Array);
      assert.ok(mesh.indices instanceof Uint32Array);
      assert.ok(mesh.vertices.length > 0, 'Terrain mesh must have vertices');
      assert.ok(mesh.indices.length > 0, 'Terrain mesh must have indices');
    });

    it('should have finite terrain height values', () => {
      const heights = [
        terrainHeight(0, 0),
        terrainHeight(1000, 1000),
        terrainHeight(-5000, 5000),
        terrainHeight(0, -10000)
      ];
      for (const h of heights) {
        assert.ok(Number.isFinite(h), 'Terrain height must be finite');
      }
    });

    it('should return zero height outside terrain bounds', () => {
      const outside = terrainHeight(20000, 20000);
      assert.strictEqual(outside, 0, 'Height outside bounds must be zero');
    });

    it('should have non-negative terrain height', () => {
      const heights = [
        terrainHeight(0, 0),
        terrainHeight(5000, -5000),
        terrainHeight(-3000, 7000)
      ];
      for (const h of heights) {
        assert.ok(h >= 0, 'Terrain height must be non-negative');
      }
    });

    it('should create water mesh', () => {
      const mesh = createWater();
      assert.ok(mesh.vertices instanceof Float32Array);
      assert.ok(mesh.indices instanceof Uint32Array);
      assert.ok(mesh.vertices.length > 0, 'Water mesh must have vertices');
      assert.ok(mesh.indices.length > 0, 'Water mesh must have indices');
    });

    it('should create cloud mesh', () => {
      const mesh = createClouds();
      assert.ok(mesh.vertices instanceof Float32Array);
      assert.ok(mesh.indices instanceof Uint32Array);
      assert.ok(mesh.vertices.length > 0, 'Cloud mesh must have vertices');
      assert.ok(mesh.indices.length > 0, 'Cloud mesh must have indices');
    });
  });

  describe('G08: Scenery and primitive geometry', () => {
    it('should create propeller mesh', () => {
      const mesh = createPropeller();
      assert.ok(mesh.vertices instanceof Float32Array);
      assert.ok(mesh.indices instanceof Uint32Array);
      assert.ok(mesh.vertices.length > 0, 'Propeller mesh must have vertices');
      assert.ok(mesh.indices.length > 0, 'Propeller mesh must have indices');
    });

    it('should create primitives object with cube, sphere, and shadow', () => {
      const primitives = createPrimitives();
      assert.ok(primitives.cube);
      assert.ok(primitives.sphere);
      assert.ok(primitives.shadow);
    });

    it('should have valid cube geometry', () => {
      const primitives = createPrimitives();
      assert.ok(primitives.cube.vertices instanceof Float32Array);
      assert.ok(primitives.cube.indices instanceof Uint32Array);
      assert.ok(primitives.cube.vertices.length > 0, 'Cube must have vertices');
      assert.ok(primitives.cube.indices.length > 0, 'Cube must have indices');
    });

    it('should have valid sphere geometry', () => {
      const primitives = createPrimitives();
      assert.ok(primitives.sphere.vertices instanceof Float32Array);
      assert.ok(primitives.sphere.indices instanceof Uint32Array);
      assert.ok(primitives.sphere.vertices.length > 0, 'Sphere must have vertices');
      assert.ok(primitives.sphere.indices.length > 0, 'Sphere must have indices');
    });

    it('should have valid shadow geometry', () => {
      const primitives = createPrimitives();
      assert.ok(primitives.shadow.vertices instanceof Float32Array);
      assert.ok(primitives.shadow.indices instanceof Uint32Array);
      assert.ok(primitives.shadow.vertices.length > 0, 'Shadow must have vertices');
      assert.ok(primitives.shadow.indices.length > 0, 'Shadow must have indices');
    });

    it('should have finite primitive vertex data', () => {
      const primitives = createPrimitives();
      for (const mesh of Object.values(primitives)) {
        for (let i = 0; i < mesh.vertices.length; i++) {
          assert.ok(Number.isFinite(mesh.vertices[i]), 'All primitive vertices must be finite');
        }
        for (let i = 0; i < mesh.indices.length; i++) {
          assert.ok(Number.isFinite(mesh.indices[i]), 'All primitive indices must be finite');
        }
      }
    });
  });
});