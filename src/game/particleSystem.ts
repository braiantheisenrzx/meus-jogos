// Modular particle palettes and Canvas 2D renderers for DungeonWaveEngine

export interface ZoneDustPalette {
  colors: [string, string, string];
  outline: string;
  emberAccent?: string;
}

function normalizeZone(zoneName: string): string {
  return zoneName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function getZoneDustPalette(zoneName: string): ZoneDustPalette {
  const z = normalizeZone(zoneName);

  if (
    z.includes('vulcan') ||
    z.includes('cratera') ||
    z.includes('forja') ||
    z.includes('carmesim') ||
    z.includes('magma')
  ) {
    return {
      colors: ['#78716C', '#A8A29E', '#57534E'],
      outline: 'rgba(28, 25, 23, 0.52)',
      emberAccent: '#FB923C',
    };
  }

  if (z.includes('geleira') || z.includes('gelo') || z.includes('frost')) {
    return {
      colors: ['#F0F9FF', '#BAE6FD', '#E0F2FE'],
      outline: 'rgba(14, 116, 144, 0.36)',
    };
  }

  if (z.includes('dunas') || z.includes('deserto')) {
    return {
      colors: ['#FDE68A', '#FCD34D', '#D97706'],
      outline: 'rgba(120, 53, 15, 0.38)',
    };
  }

  if (z.includes('costa') || z.includes('coral') || z.includes('submers')) {
    return {
      colors: ['#E0F2FE', '#7DD3FC', '#BAE6FD'],
      outline: 'rgba(12, 74, 110, 0.36)',
    };
  }

  if (
    z.includes('assombrad') ||
    z.includes('pantan') ||
    z.includes('brumas') ||
    z.includes('toxic') ||
    z.includes('eclipse')
  ) {
    return {
      colors: ['#94A3B8', '#A78BFA', '#64748B'],
      outline: 'rgba(30, 27, 75, 0.45)',
    };
  }

  if (
    z.includes('astral') ||
    z.includes('paradox') ||
    z.includes('eterno') ||
    z.includes('ultrac') ||
    z.includes('psiquic') ||
    z.includes('cidadela') ||
    z.includes('trono') ||
    z.includes('infinito')
  ) {
    return {
      colors: ['#DDD6FE', '#93C5FD', '#C4B5FD'],
      outline: 'rgba(30, 27, 75, 0.42)',
      emberAccent: '#FDE047',
    };
  }

  if (z.includes('trovej') || z.includes('usina')) {
    return {
      colors: ['#CBD5E1', '#94A3B8', '#E2E8F0'],
      outline: 'rgba(15, 23, 42, 0.44)',
      emberAccent: '#FACC15',
    };
  }

  if (z.includes('ruina') || z.includes('torre') || z.includes('caverna') || z.includes('vale')) {
    return {
      colors: ['#CBD5E1', '#94A3B8', '#A8A29E'],
      outline: 'rgba(15, 23, 42, 0.42)',
    };
  }

  // Default forest / meadow / trail / arena
  return {
    colors: ['#D6C7A1', '#C4B58D', '#A7C496'],
    outline: 'rgba(20, 38, 22, 0.36)',
  };
}

export function drawDustPuffParticle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
  alpha: number,
  outline = 'rgba(15, 23, 42, 0.38)'
): void {
  const r = Math.max(1.8, size);
  const a = Math.max(0, Math.min(1, alpha));
  ctx.save();
  ctx.globalAlpha = a * 0.72;
  ctx.translate(x, y);

  // Soft GBA-style pixel-puff silhouette
  ctx.fillStyle = outline;
  ctx.beginPath();
  ctx.arc(0, 0.6, r + 1.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.arc(-r * 0.42, r * 0.14, r * 0.62, 0, Math.PI * 2);
  ctx.arc(r * 0.42, r * 0.12, r * 0.58, 0, Math.PI * 2);
  ctx.fill();

  // Soft top highlight on larger puffs
  if (r >= 3.2) {
    ctx.globalAlpha = a * 0.32;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-r * 0.15, -r * 0.28, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawSparkStreakParticle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  vx: number,
  vy: number,
  size: number,
  color: string,
  alpha: number
): void {
  const speed = Math.hypot(vx, vy);
  const angle = speed > 1 ? Math.atan2(vy, vx) : 0;
  const tailLen = Math.max(size * 2.1, Math.min(26, speed * 0.068 + size * 1.6));
  const halfThick = Math.max(1.1, size * (0.34 + alpha * 0.3));

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Dark crisp contrast edge
  ctx.fillStyle = 'rgba(15, 23, 42, 0.68)';
  ctx.beginPath();
  ctx.moveTo(halfThick + 1.5, 0);
  ctx.lineTo(-tailLen - 1.2, -halfThick - 0.9);
  ctx.lineTo(-tailLen * 0.72, 0);
  ctx.lineTo(-tailLen - 1.2, halfThick + 0.9);
  ctx.closePath();
  ctx.fill();

  // Colored tapered spark trail
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(halfThick * 1.15, 0);
  ctx.lineTo(-tailLen, -halfThick);
  ctx.lineTo(-tailLen * 0.65, 0);
  ctx.lineTo(-tailLen, halfThick);
  ctx.closePath();
  ctx.fill();

  // White-hot leading tip
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(0, 0, Math.max(1.6, halfThick * 1.1), Math.max(0.9, halfThick * 0.52), 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawShieldShardParticle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  angle: number,
  color: string,
  alpha: number
): void {
  const r = Math.max(2, size * (0.45 + alpha * 0.65));
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.translate(x, y);
  ctx.rotate(angle);

  ctx.fillStyle = 'rgba(15, 23, 42, 0.7)';
  ctx.beginPath();
  ctx.moveTo(0, -(r + 1.2));
  ctx.lineTo(r * 0.7 + 1, 0);
  ctx.lineTo(0, r * 0.9 + 1.1);
  ctx.lineTo(-(r * 0.55 + 1), -r * 0.15);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.65, 0);
  ctx.lineTo(0, r * 0.85);
  ctx.lineTo(-r * 0.5, -r * 0.15);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.75);
  ctx.lineTo(r * 0.25, -r * 0.1);
  ctx.lineTo(-r * 0.2, -r * 0.15);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}
