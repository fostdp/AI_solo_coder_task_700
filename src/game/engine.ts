import {
  SiegeFramework,
  siegeFramework,
  getGateMaterial,
  type GateMaterial,
  type SiegeHitRecord,
  type SiegeSnapshot,
} from './physics';
import { Renderer, GameState, Particle } from './renderer';

export type { SiegeHitRecord, SiegeSnapshot };

export class GameEngine {
  private renderer: Renderer;
  private state: GameState;
  private framework: SiegeFramework;
  private animationFrameId: number | null = null;
  private lastTimestamp: number = 0;
  private swingTime: number = 0;
  private breakthroughCallback: ((snapshot: SiegeSnapshot) => void) | null = null;
  private shakeAmount: number = 0;

  constructor(canvas: HTMLCanvasElement, framework?: SiegeFramework) {
    this.renderer = new Renderer(canvas);
    this.framework = framework ?? siegeFramework;
    const defaultMaterial = getGateMaterial('iron');
    this.state = {
      swingAngle: 0,
      weight: 500,
      amplitude: Math.PI / 4,
      durability: 100,
      impactForce: 0,
      maxImpactForce: 0,
      cumulativeForce: 0,
      totalHits: 0,
      totalTime: 0,
      phase: 'idle',
      particles: [],
      hitRecords: [],
      gateMaterial: defaultMaterial,
      currentAmplitude: Math.PI / 4,
      impactFlash: 0,
    };
  }

  start(weight: number, amplitude: number, gateMaterialId: string = 'iron'): void {
    const material = getGateMaterial(gateMaterialId);
    this.state.weight = weight;
    this.state.amplitude = amplitude;
    this.state.currentAmplitude = amplitude;
    this.state.gateMaterial = material;
    this.state.phase = 'swinging';
    this.state.swingAngle = amplitude;
    this.swingTime = 0;
    this.lastTimestamp = performance.now();
    this.loop(this.lastTimestamp);
  }

  stop(): void {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  reset(): void {
    this.stop();
    const defaultMaterial = getGateMaterial('iron');
    this.state = {
      swingAngle: 0,
      weight: 500,
      amplitude: Math.PI / 4,
      durability: 100,
      impactForce: 0,
      maxImpactForce: 0,
      cumulativeForce: 0,
      totalHits: 0,
      totalTime: 0,
      phase: 'idle',
      particles: [],
      hitRecords: [],
      gateMaterial: defaultMaterial,
      currentAmplitude: Math.PI / 4,
      impactFlash: 0,
    };
    this.swingTime = 0;
    this.shakeAmount = 0;
    this.renderer.drawScene(this.state);
  }

  getState(): GameState {
    return { ...this.state };
  }

  onBreakthrough(callback: (snapshot: SiegeSnapshot) => void): void {
    this.breakthroughCallback = callback;
  }

  private loop = (timestamp: number): void => {
    const dt = Math.min((timestamp - this.lastTimestamp) / 1000, 0.05);
    this.lastTimestamp = timestamp;

    this.update(dt);
    this.render();

    if (this.state.phase !== 'broken') {
      this.animationFrameId = requestAnimationFrame(this.loop);
    }
  };

  private update(dt: number): void {
    if (this.state.phase === 'swinging' || this.state.phase === 'impact') {
      this.state.totalTime += dt;
      this.swingTime += dt;

      const prevAngle = this.state.swingAngle;
      const newAngle = this.framework.swing.angle(this.state.currentAmplitude, this.swingTime);
      this.state.swingAngle = newAngle;

      if (prevAngle > 0 && newAngle <= 0 && this.state.phase === 'swinging') {
        this.state.phase = 'impact';

        const hitRecord = this.framework.calculateHit(
          this.state.weight,
          this.state.currentAmplitude,
          this.state.durability,
          this.state.gateMaterial.threshold,
          this.state.totalHits + 1,
          this.state.totalTime,
        );

        this.state.impactForce = hitRecord.force;
        this.state.maxImpactForce = Math.max(this.state.maxImpactForce, hitRecord.force);
        this.state.cumulativeForce += hitRecord.force;
        this.state.durability = hitRecord.durabilityAfter;
        this.state.totalHits += 1;
        this.shakeAmount = Math.min(15, 5 + hitRecord.force / 10000);

        this.state.hitRecords.push(hitRecord);

        this.state.impactFlash = Math.min(1, hitRecord.force / 50000);
        this.spawnImpactParticles(hitRecord.force);

        if (this.framework.destruction.isBreached(this.state.durability)) {
          this.state.phase = 'broken';
          this.state.swingAngle = 0;
          this.spawnCollapseParticles();
          if (this.breakthroughCallback) {
            const snapshot = this.framework.buildSnapshot(
              this.state.hitRecords,
              this.state.totalTime,
              this.state.gateMaterial.id,
            );
            this.breakthroughCallback(snapshot);
          }
        } else {
          this.state.phase = 'swinging';
          this.state.currentAmplitude = this.framework.swing.decayAmplitude(this.state.currentAmplitude);
          this.state.amplitude = this.state.currentAmplitude;
          this.swingTime = 0;
          this.state.swingAngle = this.state.currentAmplitude;
        }
      }
    }

    this.updateParticles(dt);

    if (this.shakeAmount > 0) {
      this.shakeAmount *= 0.9;
      if (this.shakeAmount < 0.3) {
        this.shakeAmount = 0;
      }
    }

    if (this.state.impactFlash > 0) {
      this.state.impactFlash *= 0.85;
      if (this.state.impactFlash < 0.01) {
        this.state.impactFlash = 0;
      }
    }
  }

  private render(): void {
    try {
      const canvas = this.renderer['canvas'];
      if (this.shakeAmount > 0) {
        const ctx = canvas.getContext('2d')!;
        const sx = (Math.random() - 0.5) * this.shakeAmount * 2;
        const sy = (Math.random() - 0.5) * this.shakeAmount * 2;
        ctx.save();
        ctx.translate(sx, sy);
        this.renderer.drawScene(this.state);
        ctx.restore();
      } else {
        this.renderer.drawScene(this.state);
      }
    } catch {
      // render errors should not crash the game loop
    }
  }

  private spawnImpactParticles(force: number): void {
    const canvas = this.renderer['canvas'];
    const w = canvas.width;
    const h = canvas.height;
    const gateX = w * 0.3;
    const gateY = h * 0.55;
    const count = Math.min(Math.floor(force / 5000), 25);

    for (let i = 0; i < count; i++) {
      const p: Particle = {
        x: gateX,
        y: gateY + (Math.random() - 0.5) * 40,
        vx: -Math.random() * 80 - 20,
        vy: (Math.random() - 0.5) * 120,
        life: 0.5 + Math.random() * 0.5,
        maxLife: 0.5 + Math.random() * 0.5,
        type: 'spark',
        size: 2 + Math.random() * 3,
      };
      this.state.particles.push(p);
    }

    for (let i = 0; i < count / 2; i++) {
      const p: Particle = {
        x: gateX,
        y: gateY + (Math.random() - 0.5) * 50,
        vx: -Math.random() * 40 - 10,
        vy: (Math.random() - 0.5) * 60 - 20,
        life: 0.8 + Math.random() * 0.7,
        maxLife: 0.8 + Math.random() * 0.7,
        type: 'dust',
        size: 4 + Math.random() * 6,
      };
      this.state.particles.push(p);
    }

    for (let i = 0; i < count / 3; i++) {
      const p: Particle = {
        x: gateX,
        y: gateY + (Math.random() - 0.5) * 40,
        vx: -Math.random() * 100 - 30,
        vy: (Math.random() - 0.5) * 150,
        life: 0.6 + Math.random() * 0.6,
        maxLife: 0.6 + Math.random() * 0.6,
        type: 'debris',
        size: 3 + Math.random() * 5,
      };
      this.state.particles.push(p);
    }

    for (let i = 0; i < Math.ceil(count / 4); i++) {
      const p: Particle = {
        x: gateX + (Math.random() - 0.5) * 20,
        y: gateY + (Math.random() - 0.5) * 30,
        vx: (Math.random() - 0.5) * 30,
        vy: -Math.random() * 40 - 15,
        life: 0.4 + Math.random() * 0.3,
        maxLife: 0.4 + Math.random() * 0.3,
        type: 'flame',
        size: 5 + Math.random() * 4,
      };
      this.state.particles.push(p);
    }

    for (let i = 0; i < 3; i++) {
      const p: Particle = {
        x: gateX,
        y: gateY + (Math.random() - 0.5) * 30,
        vx: (Math.random() - 0.5) * 60,
        vy: (Math.random() - 0.5) * 60,
        life: 0.3,
        maxLife: 0.3,
        type: 'flash',
        size: 15 + Math.random() * 10,
      };
      this.state.particles.push(p);
    }
  }

  private spawnCollapseParticles(): void {
    const canvas = this.renderer['canvas'];
    const w = canvas.width;
    const h = canvas.height;
    const gateX = w * 0.19;
    const gateY = h * 0.55;

    for (let i = 0; i < 40; i++) {
      const p: Particle = {
        x: gateX + (Math.random() - 0.5) * 50,
        y: gateY + (Math.random() - 0.5) * 60,
        vx: (Math.random() - 0.5) * 150,
        vy: Math.random() * -100 - 30,
        life: 1 + Math.random() * 1,
        maxLife: 1 + Math.random() * 1,
        type: 'debris',
        size: 3 + Math.random() * 8,
      };
      this.state.particles.push(p);
    }

    for (let i = 0; i < 20; i++) {
      const p: Particle = {
        x: gateX + (Math.random() - 0.5) * 40,
        y: gateY + (Math.random() - 0.5) * 40,
        vx: (Math.random() - 0.5) * 60,
        vy: -Math.random() * 50 - 10,
        life: 1.5 + Math.random() * 1,
        maxLife: 1.5 + Math.random() * 1,
        type: 'dust',
        size: 8 + Math.random() * 12,
      };
      this.state.particles.push(p);
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.state.particles.length - 1; i >= 0; i--) {
      const p = this.state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 200 * dt;
      p.life -= dt;
      if (p.life <= 0) {
        this.state.particles.splice(i, 1);
      }
    }
  }
}
