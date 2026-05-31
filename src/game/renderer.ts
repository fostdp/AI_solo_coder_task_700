import { type GateMaterial, type SiegeHitRecord } from './physics';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  type: 'spark' | 'dust' | 'debris' | 'flame' | 'flash';
  size: number;
}

export interface GameState {
  swingAngle: number;
  weight: number;
  amplitude: number;
  currentAmplitude: number;
  durability: number;
  impactForce: number;
  maxImpactForce: number;
  cumulativeForce: number;
  totalHits: number;
  totalTime: number;
  phase: 'idle' | 'swinging' | 'impact' | 'broken';
  particles: Particle[];
  hitRecords: SiegeHitRecord[];
  gateMaterial: GateMaterial;
  impactFlash: number;
}

const COLORS = {
  darkBase: '#2D2D2D',
  copperGold: '#C8956C',
  deepRed: '#8B2500',
  stoneGray: '#6B6B6B',
  woodBrown: '#8B6914',
};

export class Renderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private frameCount: number = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
  }

  drawScene(state: GameState): void {
    this.frameCount++;
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);
    this.drawBackground(ctx, w, h);
    this.drawCastle(ctx, w, h, state.durability, state.gateMaterial);
    this.drawBatteringRam(ctx, w, h, state.swingAngle, state.weight);
    this.drawFlames(ctx, w, h, state);
    this.drawParticles(ctx, state.particles);
    if (state.impactFlash > 0) {
      this.drawImpactFlash(ctx, w, h, state.impactFlash);
    }
    this.drawHUD(ctx, w, h, state);
  }

  drawBackground(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const gradient = ctx.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, '#0a0a1a');
    gradient.addColorStop(0.4, '#1a1a3a');
    gradient.addColorStop(1, '#2D2D2D');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 60; i++) {
      const sx = (i * 137.508 + 47) % w;
      const sy = (i * 97.3 + 13) % (h * 0.5);
      const brightness = 150 + Math.floor(Math.random() * 105);
      ctx.fillStyle = `rgb(${brightness}, ${brightness}, ${brightness + 20})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 0.5 + Math.random() * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#1a1a2a';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.65);
    for (let x = 0; x <= w; x += 40) {
      const mh = h * 0.55 + Math.sin(x * 0.008) * 30 + Math.sin(x * 0.015) * 20;
      ctx.lineTo(x, mh);
    }
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#252535';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.7);
    for (let x = 0; x <= w; x += 30) {
      const mh = h * 0.62 + Math.sin(x * 0.012 + 1) * 25 + Math.sin(x * 0.02 + 2) * 15;
      ctx.lineTo(x, mh);
    }
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    const groundGrad = ctx.createLinearGradient(0, h * 0.78, 0, h);
    groundGrad.addColorStop(0, '#3a3a2a');
    groundGrad.addColorStop(1, '#2a2a1a');
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, h * 0.78, w, h * 0.22);
  }

  drawCastle(ctx: CanvasRenderingContext2D, w: number, h: number, durability: number, material: GateMaterial): void {
    const castleX = w * 0.08;
    const castleW = w * 0.22;
    const castleTop = h * 0.15;
    const castleBottom = h * 0.78;
    const gateW = castleW * 0.45;
    const gateH = castleBottom - h * 0.35;
    const gateX = castleX + (castleW - gateW) / 2;
    const gateY = castleBottom - gateH;
    const durabilityPct = durability / 100;

    ctx.fillStyle = '#5a5a5a';
    ctx.fillRect(castleX - w * 0.03, castleTop, w * 0.04, castleBottom - castleTop);
    ctx.fillRect(castleX + castleW - w * 0.01, castleTop, w * 0.04, castleBottom - castleTop);

    const towerW = w * 0.04;
    const towerH = (castleBottom - castleTop) * 0.2;
    for (const tx of [castleX - w * 0.03, castleX + castleW - w * 0.01]) {
      ctx.fillStyle = '#4a4a4a';
      ctx.fillRect(tx, castleTop - towerH, towerW, towerH);
      ctx.fillStyle = COLORS.stoneGray;
      for (let j = 0; j < 3; j++) {
        ctx.fillRect(tx + j * (towerW / 3), castleTop - towerH, towerW / 6, towerH * 0.3);
      }
    }

    ctx.fillStyle = COLORS.stoneGray;
    ctx.fillRect(castleX, castleTop, castleW, castleBottom - castleTop);

    ctx.strokeStyle = '#555555';
    ctx.lineWidth = 1;
    const brickW = castleW / 5;
    const brickH = (castleBottom - castleTop) / 18;
    for (let row = 0; row < 18; row++) {
      const offset = row % 2 === 0 ? 0 : brickW / 2;
      for (let col = -1; col < 6; col++) {
        const bx = castleX + col * brickW + offset;
        const by = castleTop + row * brickH;
        ctx.strokeRect(bx, by, brickW, brickH);
      }
    }

    for (let i = 0; i < 5; i++) {
      const merlonW = castleW / 10;
      const merlonH = castleTop * 0.3;
      const mx = castleX + i * (merlonW * 2);
      ctx.fillStyle = COLORS.stoneGray;
      ctx.fillRect(mx, castleTop - merlonH, merlonW, merlonH);
    }

    const baseColor = material.color;
    const r = parseInt(baseColor.slice(1, 3), 16);
    const g = parseInt(baseColor.slice(3, 5), 16);
    const b = parseInt(baseColor.slice(5, 7), 16);
    const dr = Math.floor(r * (0.5 + 0.5 * durabilityPct));
    const dg = Math.floor(g * (0.5 + 0.5 * durabilityPct));
    const db = Math.floor(b * (0.5 + 0.5 * durabilityPct));
    ctx.fillStyle = `rgb(${dr}, ${dg}, ${db})`;
    ctx.beginPath();
    ctx.moveTo(gateX, castleBottom);
    ctx.lineTo(gateX, gateY + gateW / 2);
    ctx.arc(gateX + gateW / 2, gateY + gateW / 2, gateW / 2, Math.PI, 0, false);
    ctx.lineTo(gateX + gateW, castleBottom);
    ctx.closePath();
    ctx.fill();

    const woodDark = `rgb(${Math.floor(dr * 0.6)}, ${Math.floor(dg * 0.6)}, ${Math.floor(db * 0.6)})`;
    ctx.strokeStyle = woodDark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gateX + gateW / 2, gateY + gateW / 2);
    ctx.lineTo(gateX, gateY + gateW / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(gateX + gateW / 2, gateY + gateW / 2);
    ctx.lineTo(gateX + gateW, gateY + gateW / 2);
    ctx.stroke();
    for (let rad = gateW / 2; rad > 0; rad -= gateW / 4) {
      ctx.beginPath();
      ctx.arc(gateX + gateW / 2, gateY + gateW / 2, rad, 0, Math.PI, false);
      ctx.stroke();
    }

    if (durabilityPct < 0.8 && durabilityPct > 0) {
      const crackCount = Math.floor((1 - durabilityPct) * 12);
      ctx.strokeStyle = material.crackColor;
      ctx.lineWidth = 1.5 + (1 - durabilityPct) * 2.5;
      for (let i = 0; i < crackCount; i++) {
        const cx = gateX + gateW * (0.1 + (i * 0.8) / crackCount);
        const cy = gateY + gateH * (0.15 + (i * 0.7) / crackCount);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        const jitter = (1 - durabilityPct) * 15;
        ctx.lineTo(cx + (Math.random() - 0.5) * (20 + jitter), cy + Math.random() * (25 + jitter));
        ctx.lineTo(cx + (Math.random() - 0.5) * (15 + jitter), cy + Math.random() * (30 + jitter) + 10);
        ctx.stroke();

        if (durabilityPct < 0.5) {
          ctx.beginPath();
          ctx.moveTo(cx + 5, cy + 8);
          ctx.lineTo(cx + (Math.random() - 0.5) * 30, cy + Math.random() * 20 + 20);
          ctx.stroke();
        }
      }
    }

    if (durabilityPct < 0.3 && durabilityPct > 0) {
      const holeSize = 1 - durabilityPct / 0.3;
      ctx.fillStyle = '#0a0a0a';
      ctx.beginPath();
      ctx.ellipse(
        gateX + gateW / 2,
        castleBottom - gateH * 0.3,
        gateW * 0.25 * holeSize,
        gateH * 0.15 * holeSize,
        0, 0, Math.PI * 2
      );
      ctx.fill();

      if (holeSize > 0.5) {
        ctx.beginPath();
        ctx.ellipse(
          gateX + gateW * 0.3,
          castleBottom - gateH * 0.5,
          gateW * 0.15 * (holeSize - 0.5) * 2,
          gateH * 0.1 * (holeSize - 0.5) * 2,
          0, 0, Math.PI * 2
        );
        ctx.fill();
      }
    }

    if (durability <= 0) {
      ctx.fillStyle = '#0a0a0a';
      ctx.fillRect(gateX, gateY, gateW, gateH);

      ctx.fillStyle = COLORS.stoneGray;
      for (let i = 0; i < 8; i++) {
        const rx = gateX + Math.random() * gateW;
        const ry = gateY + Math.random() * gateH;
        const rw = 5 + Math.random() * 12;
        const rh = 3 + Math.random() * 8;
        ctx.fillRect(rx, ry, rw, rh);
      }

      ctx.fillStyle = '#1a0a0a';
      ctx.beginPath();
      ctx.ellipse(gateX + gateW / 2, castleBottom - gateH * 0.4, gateW * 0.35, gateH * 0.25, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.font = '10px monospace';
    ctx.fillStyle = COLORS.copperGold;
    ctx.textAlign = 'center';
    ctx.fillText(material.name, castleX + castleW / 2, castleTop + 14);
  }

  drawBatteringRam(ctx: CanvasRenderingContext2D, w: number, h: number, angle: number, weight: number): void {
    const pivotX = w * 0.62;
    const pivotY = h * 0.42;
    const armLength = w * 0.28;
    const scale = 0.7 + (weight / 2000) * 0.5;
    const hammerSize = 12 * scale;

    const cartX = w * 0.52;
    const cartY = h * 0.72;
    const cartW = w * 0.22;
    const cartH = h * 0.06;

    ctx.fillStyle = COLORS.woodBrown;
    ctx.fillRect(cartX, cartY, cartW, cartH);

    ctx.fillStyle = COLORS.copperGold;
    ctx.fillRect(cartX + 5, cartY - 4, cartW - 10, 4);
    ctx.fillRect(cartX + 5, cartY + cartH, cartW - 10, 4);

    ctx.fillStyle = '#5a4a1a';
    ctx.fillRect(cartX + cartW * 0.1, cartY - h * 0.15, 6, h * 0.15);
    ctx.fillRect(cartX + cartW * 0.9 - 6, cartY - h * 0.15, 6, h * 0.15);

    ctx.fillStyle = COLORS.copperGold;
    ctx.fillRect(cartX + cartW * 0.1 - 4, cartY - h * 0.15, 14, 5);
    ctx.fillRect(cartX + cartW * 0.9 - 10, cartY - h * 0.15, 14, 5);

    const wheelR = h * 0.035;
    const wheelY = cartY + cartH + wheelR;
    ctx.fillStyle = '#4a3a1a';
    for (const wx of [cartX + cartW * 0.18, cartX + cartW * 0.5, cartX + cartW * 0.82]) {
      ctx.beginPath();
      ctx.arc(wx, wheelY, wheelR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#3a2a0a';
      ctx.beginPath();
      ctx.arc(wx, wheelY, wheelR * 0.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#5a4a2a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(wx, wheelY, wheelR * 0.35, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#4a3a1a';
      for (let s = 0; s < 4; s++) {
        const sa = (s * Math.PI) / 2;
        ctx.strokeStyle = '#3a2a0a';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(wx, wheelY);
        ctx.lineTo(wx + Math.cos(sa) * wheelR * 0.8, wheelY + Math.sin(sa) * wheelR * 0.8);
        ctx.stroke();
      }
    }

    ctx.fillStyle = COLORS.woodBrown;
    ctx.fillRect(pivotX - 3, pivotY - 8, 6, 16);

    const hammerX = pivotX - Math.sin(angle) * armLength;
    const hammerY = pivotY + Math.cos(angle) * armLength;

    ctx.strokeStyle = COLORS.woodBrown;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY);
    ctx.lineTo(hammerX, hammerY);
    ctx.stroke();

    ctx.strokeStyle = '#6a5a1a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY);
    ctx.lineTo(hammerX, hammerY);
    ctx.stroke();

    ctx.fillStyle = COLORS.copperGold;
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#5a5a5a';
    ctx.fillRect(hammerX - hammerSize, hammerY - hammerSize * 0.6, hammerSize * 2, hammerSize * 1.2);

    ctx.fillStyle = COLORS.deepRed;
    ctx.fillRect(hammerX - hammerSize + 2, hammerY - hammerSize * 0.6 + 2, hammerSize * 2 - 4, hammerSize * 0.4);

    ctx.fillStyle = COLORS.copperGold;
    ctx.fillRect(hammerX - hammerSize - 3, hammerY - hammerSize * 0.8, 6, hammerSize * 1.6);
    ctx.fillRect(hammerX + hammerSize - 3, hammerY - hammerSize * 0.8, 6, hammerSize * 1.6);

    ctx.fillStyle = '#3a3a3a';
    for (let s = -1; s <= 1; s += 2) {
      for (let b = -1; b <= 1; b += 2) {
        ctx.beginPath();
        ctx.arc(
          hammerX + s * (hammerSize * 0.6),
          hammerY + b * (hammerSize * 0.3),
          2, 0, Math.PI * 2
        );
        ctx.fill();
      }
    }
  }

  drawFlames(ctx: CanvasRenderingContext2D, w: number, h: number, state: GameState): void {
    if (state.phase !== 'swinging' && state.phase !== 'impact') return

    const cartX = w * 0.52;
    const cartY = h * 0.72;
    const cartW = w * 0.22;

    const torchPositions = [
      { x: cartX + cartW * 0.15, y: cartY - h * 0.15 },
      { x: cartX + cartW * 0.85, y: cartY - h * 0.15 },
    ];

    for (const torch of torchPositions) {
      const flicker = Math.sin(this.frameCount * 0.15 + torch.x) * 3;
      const flicker2 = Math.cos(this.frameCount * 0.2 + torch.y) * 2;

      ctx.fillStyle = '#4a3a1a';
      ctx.fillRect(torch.x - 1.5, torch.y - 8, 3, 8);

      const flameH = 10 + flicker;
      const grad = ctx.createRadialGradient(
        torch.x, torch.y - 8 - flameH / 2, 1,
        torch.x + flicker2, torch.y - 8 - flameH / 2, 8
      );
      grad.addColorStop(0, 'rgba(255, 200, 50, 0.9)');
      grad.addColorStop(0.4, 'rgba(255, 100, 20, 0.7)');
      grad.addColorStop(0.8, 'rgba(200, 50, 10, 0.3)');
      grad.addColorStop(1, 'rgba(100, 20, 5, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(torch.x + flicker2, torch.y - 8 - flameH / 2, 6 + Math.abs(flicker) * 0.5, flameH / 2 + 2, 0, 0, Math.PI * 2);
      ctx.fill();

      const glowGrad = ctx.createRadialGradient(
        torch.x, torch.y - 12, 5,
        torch.x, torch.y - 12, 25
      );
      glowGrad.addColorStop(0, 'rgba(255, 150, 50, 0.08)');
      glowGrad.addColorStop(1, 'rgba(255, 100, 20, 0)');
      ctx.fillStyle = glowGrad;
      ctx.beginPath();
      ctx.arc(torch.x, torch.y - 12, 25, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawImpactFlash(ctx: CanvasRenderingContext2D, w: number, h: number, intensity: number): void {
    const gateX = w * 0.3;
    const gateY = h * 0.55;
    const radius = 30 + intensity * 60;

    const grad = ctx.createRadialGradient(gateX, gateY, 0, gateX, gateY, radius);
    grad.addColorStop(0, `rgba(255, 200, 100, ${0.6 * intensity})`);
    grad.addColorStop(0.3, `rgba(255, 150, 50, ${0.3 * intensity})`);
    grad.addColorStop(0.7, `rgba(255, 80, 20, ${0.1 * intensity})`);
    grad.addColorStop(1, 'rgba(255, 50, 10, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(gateX, gateY, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]): void {
    for (const p of particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      if (alpha <= 0) continue;
      if (p.type === 'spark') {
        const brightness = Math.floor(200 + 55 * alpha);
        ctx.fillStyle = `rgba(${brightness}, ${Math.floor(brightness * 0.6)}, ${Math.floor(brightness * 0.2)}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0.1, p.size * alpha), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === 'dust') {
        ctx.fillStyle = `rgba(139, 105, 20, ${alpha * 0.5})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0.1, p.size * (1 + (1 - alpha) * 2)), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === 'debris') {
        ctx.fillStyle = `rgba(107, 107, 107, ${alpha})`;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      } else if (p.type === 'flame') {
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, Math.max(0.1, p.size));
        grad.addColorStop(0, `rgba(255, 200, 50, ${alpha * 0.8})`);
        grad.addColorStop(0.5, `rgba(255, 100, 20, ${alpha * 0.4})`);
        grad.addColorStop(1, `rgba(200, 50, 10, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0.1, p.size * (1 + (1 - alpha) * 0.5)), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === 'flash') {
        ctx.fillStyle = `rgba(255, 220, 150, ${alpha * 0.6})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0.1, p.size * alpha), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  drawHUD(ctx: CanvasRenderingContext2D, w: number, h: number, state: GameState): void {
    const padding = 15;
    const barW = 200;
    const barH = 18;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(padding - 5, padding - 5, barW + 80, 155);
    ctx.strokeStyle = COLORS.copperGold;
    ctx.lineWidth = 1;
    ctx.strokeRect(padding - 5, padding - 5, barW + 80, 155);

    ctx.font = '13px monospace';
    ctx.fillStyle = COLORS.copperGold;
    ctx.textAlign = 'left';
    ctx.fillText('GATE', padding, padding + 12);

    const durPct = state.durability / 100;
    ctx.fillStyle = '#333';
    ctx.fillRect(padding, padding + 16, barW, barH);
    const barColor = durPct > 0.5 ? '#4a8c3f' : durPct > 0.25 ? '#c8a03f' : COLORS.deepRed;
    ctx.fillStyle = barColor;
    ctx.fillRect(padding, padding + 16, barW * durPct, barH);
    ctx.strokeStyle = COLORS.copperGold;
    ctx.lineWidth = 1;
    ctx.strokeRect(padding, padding + 16, barW, barH);

    ctx.fillStyle = '#fff';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.ceil(state.durability)}%`, padding + barW / 2, padding + 30);

    ctx.fillStyle = COLORS.copperGold;
    ctx.font = '13px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('FORCE', padding, padding + 52);

    const maxForce = state.gateMaterial.threshold * 3;
    const forcePct = Math.min(state.impactForce / maxForce, 1);
    ctx.fillStyle = '#333';
    ctx.fillRect(padding, padding + 56, barW, barH);
    ctx.fillStyle = forcePct > 0.7 ? COLORS.deepRed : COLORS.copperGold;
    ctx.fillRect(padding, padding + 56, barW * forcePct, barH);
    ctx.strokeStyle = COLORS.copperGold;
    ctx.lineWidth = 1;
    ctx.strokeRect(padding, padding + 56, barW, barH);

    const ampDeg = Math.round(state.currentAmplitude * 180 / Math.PI);
    ctx.fillStyle = '#fff';
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`AMP: ${ampDeg}°`, padding, padding + 92);
    ctx.fillText(`MAX: ${Math.round(state.maxImpactForce / 1000)}kN`, padding, padding + 105);
    ctx.fillText(`CUM: ${Math.round(state.cumulativeForce / 1000)}kN`, padding, padding + 118);

    ctx.fillStyle = COLORS.copperGold;
    ctx.font = '13px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`HITS: ${state.totalHits}`, padding, padding + 140);

    ctx.textAlign = 'right';
    ctx.fillText(`TIME: ${state.totalTime.toFixed(1)}s`, padding + barW + 70, padding + 140);

    if (state.phase === 'broken') {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.fillRect(0, 0, w, h);

      ctx.font = 'bold 42px serif';
      ctx.fillStyle = COLORS.copperGold;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('GATE BREACHED!', w / 2, h / 2 - 30);

      ctx.font = '20px serif';
      ctx.fillStyle = '#ddd';
      ctx.fillText(`Hits: ${state.totalHits}  Time: ${state.totalTime.toFixed(1)}s  MaxForce: ${Math.round(state.maxImpactForce / 1000)}kN`, w / 2, h / 2 + 20);
    }
  }
}
