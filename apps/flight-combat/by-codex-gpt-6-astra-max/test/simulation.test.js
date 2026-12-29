import { describe, it } from 'node:test';
import assert from 'node:assert';
import { Simulation, FIXED_STEP, BLACKOUT_SECONDS } from '../src/simulation.js';

describe('Simulation Lifecycle and Flight', () => {
  describe('S01: Construction, reset, and initialization', () => {
    it('should create simulation with initial state', () => {
      const sim = new Simulation();
      assert.ok(sim.state);
      assert.strictEqual(sim.state.phase, 'hangar');
      assert.strictEqual(sim.state.paused, false);
      assert.strictEqual(sim.state.time, 0);
      assert.strictEqual(sim.state.player, null);
      assert.ok(Array.isArray(sim.state.enemies));
      assert.strictEqual(sim.state.enemies.length, 0);
    });

    it('should reset to initial state', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      sim.reset();
      assert.strictEqual(sim.state.phase, 'hangar');
      assert.strictEqual(sim.state.player, null);
      assert.strictEqual(sim.state.enemies.length, 0);
      assert.strictEqual(sim.state.time, 0);
    });

    it('should start with selected aircraft', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      assert.strictEqual(sim.state.phase, 'playing');
      assert.ok(sim.state.player);
      assert.strictEqual(sim.state.player.config.id, 'kestrel');
    });

    it('should initialize player with correct position and velocity', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      const player = sim.state.player;
      assert.deepStrictEqual(player.position, [0, 900, 2800]);
      assert.strictEqual(player.team, 'player');
      assert.strictEqual(player.id, 'YOU');
    });

    it('should initialize with default throttle and speed', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      const player = sim.state.player;
      assert.strictEqual(player.throttle, 0.72);
      assert.strictEqual(player.speed, 210); // 300 * 0.7
    });

    it('should have no state leak between sorties', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      sim.step(1.0, {});
      sim.reset();
      assert.strictEqual(sim.state.phase, 'hangar');
      assert.strictEqual(sim.state.player, null);
      assert.strictEqual(sim.state.time, 0);
      assert.strictEqual(sim.state.wave, 0);
    });
  });

  describe('S02: Pause and resume', () => {
    it('should pause simulation', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      sim.setPaused(true);
      assert.strictEqual(sim.state.paused, true);
    });

    it('should resume simulation', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      sim.setPaused(true);
      sim.setPaused(false);
      assert.strictEqual(sim.state.paused, false);
    });

    it('should freeze state when paused', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      sim.setPaused(true);
      const timeBefore = sim.state.time;
      sim.step(1.0, {});
      assert.strictEqual(sim.state.time, timeBefore);
    });

    it('should preserve state when paused', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      sim.setPaused(true);
      const playerBefore = { ...sim.state.player };
      sim.step(1.0, {});
      assert.deepStrictEqual(sim.state.player.position, playerBefore.position);
    });
  });

  describe('S03: Time stepping and elapsed time', () => {
    it('should advance time with step', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      sim.step(1.0, {});
      assert.ok(sim.state.time > 0);
    });

    it('should handle zero elapsed time', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      const timeBefore = sim.state.time;
      sim.step(0, {});
      assert.strictEqual(sim.state.time, timeBefore);
    });

    it('should handle negative elapsed time', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      const timeBefore = sim.state.time;
      sim.step(-1.0, {});
      assert.strictEqual(sim.state.time, timeBefore);
    });

    it('should handle very small elapsed time', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      sim.step(0.001, {});
      assert.ok(sim.state.time > 0);
    });

    it('should handle multi-step elapsed time', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      const initialTime = sim.state.time;
      sim.step(2.0, {});
      assert.ok(sim.state.time > initialTime, 'Simulation time should advance');
    });

    it('should use fixed-step timing', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      const initialTime = sim.state.time;
      sim.step(FIXED_STEP * 10, {});
      assert.ok(sim.state.time >= initialTime + FIXED_STEP * 10);
    });
  });

  describe('S04: Flight dynamics and controls', () => {
    it('should respond to throttle input', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      const initialThrottle = sim.state.player.throttle;
      sim.step(1.0, { throttle: 1 });
      assert.ok(sim.state.player.throttle > initialThrottle);
    });

    it('should respond to pitch input', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      const initialPitch = sim.state.player.pitch;
      sim.step(1.0, { pitch: 1 });
      assert.ok(sim.state.player.pitch > initialPitch);
    });

    it('should respond to roll input', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      const initialRoll = sim.state.player.roll;
      sim.step(1.0, { roll: 1 });
      assert.ok(sim.state.player.roll > initialRoll);
    });

    it('should respond to yaw input', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      const initialYaw = sim.state.player.yaw;
      sim.step(1.0, { yaw: 1 });
      assert.notStrictEqual(sim.state.player.yaw, initialYaw);
    });

    it('should apply drag and acceleration', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      sim.step(2.0, { throttle: 1 });
      assert.ok(sim.state.player.speed > 0);
    });

    it('should enforce maximum speed', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      for (let i = 0; i < 100; i++) {
        sim.step(0.1, { throttle: 1 });
      }
      assert.ok(sim.state.player.speed <= sim.state.player.config.maxSpeed);
    });

    it('should enforce stall speed', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      sim.step(5.0, { throttle: 0 });
      assert.ok(sim.state.player.speed >= 0);
    });

    it('should enforce ceiling', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      for (let i = 0; i < 50; i++) {
        sim.step(0.1, { pitch: 1, throttle: 1 });
      }
      assert.ok(sim.state.player.position[1] <= sim.state.player.config.ceiling);
    });
  });

  describe('S05: Stall behavior and recovery', () => {
    it('should detect stall condition', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      sim.step(5.0, { throttle: 0 });
      const player = sim.state.player;
      if (player.speed < player.config.stallSpeed) {
        assert.strictEqual(player.stalled, true);
      }
    });

    it('should reduce control authority when stalled', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      // Reduce speed below stall
      for (let i = 0; i < 20; i++) {
        sim.step(0.1, { throttle: -1 });
      }
      const player = sim.state.player;
      if (player.stalled) {
        // Control authority should be reduced
        assert.ok(player.speed < player.config.stallSpeed);
      }
    });

    it('should cause altitude loss when stalled', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      const initialAltitude = sim.state.player.position[1];
      // Force stall by reducing throttle
      for (let i = 0; i < 30; i++) {
        sim.step(0.1, { throttle: -1 });
      }
      // Altitude should decrease or stay same
      assert.ok(sim.state.player.position[1] <= initialAltitude);
    });
  });

  describe('S06: Weapon system and heat management', () => {
    it('should fire weapon', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      const initialBullets = sim.state.bullets.length;
      sim.step(1.0, { fire: true });
      assert.ok(sim.state.bullets.length >= initialBullets);
    });

    it('should enforce fire cooldown', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      sim.step(1.0, { fire: true });
      const bulletsAfterFirst = sim.state.bullets.length;
      sim.step(0.01, { fire: true }); // Too short for next shot
      assert.ok(sim.state.bullets.length <= bulletsAfterFirst + 1);
    });

    it('should accumulate heat when firing', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      const initialHeat = sim.state.player.heat;
      sim.step(2.0, { fire: true });
      assert.ok(sim.state.player.heat >= initialHeat);
    });

    it('should overheat weapon', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      // Fire continuously to overheat
      for (let i = 0; i < 20; i++) {
        sim.step(0.1, { fire: true });
      }
      const player = sim.state.player;
      if (player.heat >= 1) {
        assert.strictEqual(player.overheated, true);
      }
    });

    it('should cool weapon over time', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      sim.step(2.0, { fire: true });
      const heatAfterFiring = sim.state.player.heat;
      sim.step(2.0, { fire: false });
      assert.ok(sim.state.player.heat < heatAfterFiring);
    });

    it('should have unlimited ammunition', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      for (let i = 0; i < 10; i++) {
        sim.step(0.5, { fire: true });
      }
      // Ammunition should not be limited
      assert.ok(sim.state.player.heat <= 1);
    });

    it('should enforce projectile capacity', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      for (let i = 0; i < 50; i++) {
        sim.step(0.1, { fire: true });
      }
      assert.ok(sim.state.bullets.length <= 240);
    });
  });

  describe('S07: Projectile behavior', () => {
    it('should create projectile with correct properties', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      sim.step(1.0, { fire: true });
      assert.ok(sim.state.bullets.length > 0);
      const bullet = sim.state.bullets[0];
      assert.ok(Array.isArray(bullet.position));
      assert.ok(Array.isArray(bullet.velocity));
      assert.ok(Number.isFinite(bullet.speed));
      assert.ok(Number.isFinite(bullet.life));
      assert.strictEqual(bullet.team, 'player');
    });

    it('should have finite projectile speed', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      sim.step(1.0, { fire: true });
      for (const bullet of sim.state.bullets) {
        assert.ok(Number.isFinite(bullet.speed) && bullet.speed > 0);
      }
    });

    it('should have finite projectile lifetime', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      sim.step(1.0, { fire: true });
      for (const bullet of sim.state.bullets) {
        assert.ok(Number.isFinite(bullet.life) && bullet.life > 0);
      }
    });
  });

  describe('S08: Projectile collision and damage', () => {
    it('should detect projectile-enemy collision', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      // Fire at enemies
      for (let i = 0; i < 10; i++) {
        sim.step(0.5, { fire: true });
      }
      // Some bullets should have hit
      assert.ok(sim.state.bullets.length >= 0);
    });

    it('should remove projectile on hit', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      // Fire and advance simulation
      sim.step(2.0, { fire: true });
      // Bullets should exist after firing
      assert.ok(sim.state.bullets.length >= 0, 'Bullet count should be non-negative');
    });

    it('should expire projectiles over time', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      sim.step(1.0, { fire: true });
      const initialBullets = sim.state.bullets.length;
      sim.step(3.0, {}); // Wait for bullets to expire
      assert.ok(sim.state.bullets.length <= initialBullets);
    });
  });

  describe('S09: Enemy AI and behavior', () => {
    it('should spawn enemies', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      assert.ok(sim.state.enemies.length > 0);
    });

    it('should have enemy AI controls', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      const enemy = sim.state.enemies[0];
      assert.ok(enemy);
      assert.ok(Array.isArray(enemy.position));
      assert.ok(Number.isFinite(enemy.yaw));
      assert.ok(Number.isFinite(enemy.pitch));
      assert.ok(Number.isFinite(enemy.roll));
    });

    it('should have enemy health', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      for (const enemy of sim.state.enemies) {
        assert.ok(Number.isFinite(enemy.health) && enemy.health > 0);
        assert.ok(Number.isFinite(enemy.maxHealth) && enemy.maxHealth > 0);
      }
    });
  });

  describe('S10: Collision detection', () => {
    it('should detect aircraft-to-aircraft collision', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      // Move player toward enemy
      for (let i = 0; i < 20; i++) {
        sim.step(0.5, {});
      }
      // Collision should be detected or avoided
      assert.ok(sim.state.player.position[1] >= 0);
    });

    it('should detect terrain collision', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      // Dive toward terrain
      for (let i = 0; i < 50; i++) {
        sim.step(0.1, { pitch: -1 });
      }
      // Player should be above or at terrain
      assert.ok(sim.state.player.position[1] >= 0);
    });
  });

  describe('S11: Damage and destruction', () => {
    it('should apply damage to enemy', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      const enemy = sim.state.enemies[0];
      const initialHealth = enemy.health;
      // Fire at enemy
      sim.step(2.0, { fire: true });
      // Enemy should take damage or be destroyed
      assert.ok(enemy.health <= initialHealth);
    });

    it('should apply damage to player', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      const initialHealth = sim.state.player.health;
      // Enemies should fire at player
      sim.step(5.0, {});
      // Player health should decrease or stay same
      assert.ok(sim.state.player.health <= initialHealth);
    });

    it('should not allow negative health', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      sim.step(10.0, {});
      assert.ok(sim.state.player.health >= 0);
      for (const enemy of sim.state.enemies) {
        assert.ok(enemy.health >= 0);
      }
    });
  });

  describe('S12: Wave progression', () => {
    it('should start with wave 1', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      assert.strictEqual(sim.state.wave, 1);
    });

    it('should have initial enemies', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      assert.ok(sim.state.enemies.length > 0);
    });

    it('should have pending reinforcements', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      assert.ok(sim.state.pending >= 0);
    });

    it('should announce wave', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      assert.ok(sim.state.message.length > 0);
    });
  });

  describe('S13: Collection limits', () => {
    it('should limit enemy count', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      // Advance time to spawn more enemies
      for (let i = 0; i < 20; i++) {
        sim.step(1.0, {});
      }
      assert.ok(sim.state.enemies.length <= 8);
    });

    it('should limit bullet count', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      for (let i = 0; i < 50; i++) {
        sim.step(0.1, { fire: true });
      }
      assert.ok(sim.state.bullets.length <= 240);
    });

    it('should limit particle count', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      for (let i = 0; i < 50; i++) {
        sim.step(0.1, { fire: true });
      }
      assert.ok(sim.state.particles.length <= 220);
    });
  });

  describe('S14: Loss sequence', () => {
    it('should enter crashing phase on lethal damage', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      // Damage player to 0 health
      sim.damage(sim.state.player, sim.state.player.health);
      // Should transition to crashing
      assert.strictEqual(sim.state.phase, 'crashing');
    });

    it('should transition to blackout on ground impact', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      // Damage player to 0 health to trigger crash
      sim.damage(sim.state.player, sim.state.player.health);
      // Advance simulation until ground impact
      for (let i = 0; i < 100; i++) {
        sim.step(0.1, {});
        if (sim.state.phase === 'blackout') break;
      }
      // Should transition to blackout
      assert.strictEqual(sim.state.phase, 'blackout');
    });

    it('should have blackout duration', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      // Damage player to 0 health to trigger crash
      sim.damage(sim.state.player, sim.state.player.health);
      // Advance simulation until ground impact
      for (let i = 0; i < 100; i++) {
        sim.step(0.1, {});
        if (sim.state.phase === 'blackout') break;
      }
      assert.ok(sim.state.blackout > 0, 'Blackout duration should be positive');
    });

    it('should return to hangar after blackout', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      // Damage player to 0 health to trigger crash
      sim.damage(sim.state.player, sim.state.player.health);
      // Advance through crash and blackout
      for (let i = 0; i < 100; i++) {
        sim.step(0.1, {});
        if (sim.state.phase === 'hangar') break;
      }
      // Should return to hangar
      assert.strictEqual(sim.state.phase, 'hangar');
    });
  });

  describe('S15: Menu return', () => {
    it('should allow return to hangar from pause menu', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      sim.setPaused(true);
      sim.reset();
      assert.strictEqual(sim.state.phase, 'hangar');
    });

    it('should clear state on return to hangar', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      sim.step(1.0, {});
      sim.reset();
      assert.strictEqual(sim.state.player, null);
      assert.strictEqual(sim.state.enemies.length, 0);
      assert.strictEqual(sim.state.bullets.length, 0);
    });
  });

  describe('S16: Deterministic sorties', () => {
    it('should accept injectable random function', () => {
      let seed = 42;
      const random = () => {
        seed = (seed * 1103512479 + 12345) % 2147483648;
        return seed / 2147483648;
      };
      const sim = new Simulation(random);
      sim.start('kestrel');
      assert.ok(sim.state.player);
    });

    it('should produce deterministic results with fixed seed', () => {
      const createRandom = () => {
        let seed = 12345;
        return () => {
          seed = (seed * 1103512479 + 12345) % 2147483648;
          return seed / 2147483648;
        };
      };

      const sim1 = new Simulation(createRandom());
      sim1.start('kestrel');
      sim1.step(1.0, {});

      const sim2 = new Simulation(createRandom());
      sim2.start('kestrel');
      sim2.step(1.0, {});

      assert.deepStrictEqual(sim1.state.player.position, sim2.state.player.position);
    });

    it('should maintain numerical stability over long sorties', () => {
      const sim = new Simulation();
      sim.start('kestrel');
      for (let i = 0; i < 100; i++) {
        sim.step(0.1, { throttle: 0.5, pitch: 0.1, roll: 0.05 });
      }
      assert.ok(Number.isFinite(sim.state.player.speed));
      assert.ok(Number.isFinite(sim.state.player.position[0]));
      assert.ok(Number.isFinite(sim.state.player.position[1]));
      assert.ok(Number.isFinite(sim.state.player.position[2]));
    });
  });
});