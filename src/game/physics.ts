export interface SwingConfig {
  gravity: number;
  pendulumLength: number;
}

export interface ImpactConfig {
  duration: number;
  decayFactor: number;
}

export interface GateMaterial {
  id: string;
  name: string;
  threshold: number;
  color: string;
  crackColor: string;
}

export const DEFAULT_SWING_CONFIG: SwingConfig = {
  gravity: 9.8,
  pendulumLength: 3,
};

export const DEFAULT_IMPACT_CONFIG: ImpactConfig = {
  duration: 0.05,
  decayFactor: 0.92,
};

export const GATE_MATERIALS: GateMaterial[] = [
  { id: 'wood', name: '木栅门', threshold: 25000, color: '#5a3a1a', crackColor: '#3a2010' },
  { id: 'iron', name: '铁皮加固门', threshold: 50000, color: '#4a4a4a', crackColor: '#2a2a2a' },
  { id: 'stone', name: '石砌城门', threshold: 80000, color: '#6a6a6a', crackColor: '#4a4a4a' },
  { id: 'bronze', name: '铜包重门', threshold: 120000, color: '#7a6a3a', crackColor: '#5a4a2a' },
];

export function getGateMaterial(id: string): GateMaterial {
  return GATE_MATERIALS.find(m => m.id === id) || GATE_MATERIALS[1];
}

export interface SiegeHitRecord {
  hitIndex: number;
  amplitude: number;
  velocity: number;
  force: number;
  damage: number;
  durabilityBefore: number;
  durabilityAfter: number;
  time: number;
}

export interface SiegeSnapshot {
  totalHits: number;
  totalTime: number;
  cumulativeForce: number;
  maxImpactForce: number;
  maxImpactAmplitude: number;
  avgForce: number;
  score: number;
  gateMaterialId: string;
  hitRecords: SiegeHitRecord[];
}

export class SiegeSwingModel {
  readonly gravity: number;
  readonly pendulumLength: number;

  constructor(config: SwingConfig = DEFAULT_SWING_CONFIG) {
    this.gravity = config.gravity;
    this.pendulumLength = config.pendulumLength;
  }

  angularFrequency(): number {
    return Math.sqrt(this.gravity / this.pendulumLength);
  }

  angle(thetaMax: number, t: number): number {
    return thetaMax * Math.cos(this.angularFrequency() * t);
  }

  velocity(thetaMax: number): number {
    return Math.sqrt(2 * this.gravity * this.pendulumLength * (1 - Math.cos(thetaMax)));
  }

  decayAmplitude(amplitude: number, decayFactor: number = DEFAULT_IMPACT_CONFIG.decayFactor): number {
    return amplitude * decayFactor;
  }
}

export class SiegeImpactModel {
  readonly duration: number;
  readonly decayFactor: number;

  constructor(config: ImpactConfig = DEFAULT_IMPACT_CONFIG) {
    this.duration = config.duration;
    this.decayFactor = config.decayFactor;
  }

  force(mass: number, velocity: number): number {
    return mass * velocity / this.duration;
  }

  forceFromAmplitude(mass: number, amplitude: number, swingModel: SiegeSwingModel): number {
    const v = swingModel.velocity(amplitude);
    return this.force(mass, v);
  }
}

export class SiegeDestructionModel {
  damage(force: number, threshold: number): number {
    return force / threshold * 100;
  }

  applyDamage(durability: number, force: number, threshold: number): number {
    return Math.max(0, durability - this.damage(force, threshold));
  }

  isBreached(durability: number): boolean {
    return durability <= 0;
  }

  score(totalTime: number, totalHits: number): number {
    const base = 1000 / (totalTime * totalHits);
    return Math.floor(base * (totalHits < 10 ? 1.5 : 1.0));
  }
}

export class SiegeFramework {
  readonly swing: SiegeSwingModel;
  readonly impact: SiegeImpactModel;
  readonly destruction: SiegeDestructionModel;

  constructor(
    swingConfig?: SwingConfig,
    impactConfig?: ImpactConfig,
  ) {
    this.swing = new SiegeSwingModel(swingConfig);
    this.impact = new SiegeImpactModel(impactConfig);
    this.destruction = new SiegeDestructionModel();
  }

  calculateHit(
    mass: number,
    amplitude: number,
    durability: number,
    threshold: number,
    hitIndex: number,
    time: number,
  ): SiegeHitRecord {
    const velocity = this.swing.velocity(amplitude);
    const force = this.impact.force(mass, velocity);
    const dmg = this.destruction.damage(force, threshold);
    const durabilityAfter = this.destruction.applyDamage(durability, force, threshold);
    return {
      hitIndex,
      amplitude,
      velocity,
      force,
      damage: dmg,
      durabilityBefore: durability,
      durabilityAfter,
      time,
    };
  }

  buildSnapshot(
    hitRecords: SiegeHitRecord[],
    totalTime: number,
    gateMaterialId: string,
  ): SiegeSnapshot {
    const totalHits = hitRecords.length;
    const cumulativeForce = hitRecords.reduce((sum, r) => sum + r.force, 0);
    const maxRecord = hitRecords.reduce((max, r) => r.force > max.force ? r : max, hitRecords[0]);
    return {
      totalHits,
      totalTime,
      cumulativeForce,
      maxImpactForce: maxRecord?.force ?? 0,
      maxImpactAmplitude: maxRecord?.amplitude ?? 0,
      avgForce: totalHits > 0 ? cumulativeForce / totalHits : 0,
      score: this.destruction.score(totalTime, totalHits),
      gateMaterialId,
      hitRecords,
    };
  }

  predictForce(mass: number, amplitudeDeg: number): number {
    const amplitudeRad = (amplitudeDeg * Math.PI) / 180;
    return this.impact.forceFromAmplitude(mass, amplitudeRad, this.swing);
  }
}

export const siegeFramework = new SiegeFramework();
