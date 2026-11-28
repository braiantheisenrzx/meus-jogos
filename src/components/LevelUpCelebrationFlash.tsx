import { useEffect, useRef, useState } from 'react';

interface LevelUpCelebrationFlashProps {
  /** Accent color of the leveling Pokémon (hex) */
  accentColor?: string;
  /** Optional key/trigger value to re-fire if component remains mounted across levels */
  triggerKey?: string | number;
}

interface BurstParticle {
  angle: number;
  speed: number;
  dist: number;
  driftY: number;
  size: number;
  color: string;
  kind: 'star' | 'orb' | 'streak';
  twinklePhase: number;
  twinkleSpeed: number;
  life: number;
  maxLife: number;
  drag: number;
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  outerR: number,
  innerR: number,
  rotation: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / 4;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function LevelUpCelebrationFlash({
  accentColor = '#FACC15',
  triggerKey,
}: LevelUpCelebrationFlashProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    setDone(false);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const totalDuration = reducedMotion ? 0.58 : 1.05;
    const palette = ['#FFFFFF', '#FEF9C3', '#FDE047', '#F59E0B', accentColor];

    const resize = () => {
      const parent = canvas.parentElement;
      const w = parent ? parent.clientWidth : window.innerWidth;
      const h = parent ? parent.clientHeight : window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { w, h };
    };

    let { w, h } = resize();
    const minDim = Math.min(w, h);
    const baseReach = Math.max(180, minDim * 0.42);

    const particleCount = reducedMotion ? 12 : 44;
    const particles: BurstParticle[] = [];
    for (let i = 0; i < particleCount; i++) {
      const spreadAngle =
        (i / particleCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.28;
      const kindRoll = Math.random();
      const kind: BurstParticle['kind'] =
        kindRoll < 0.42 ? 'star' : kindRoll < 0.78 ? 'orb' : 'streak';
      const maxLife = reducedMotion
        ? 0.36 + Math.random() * 0.2
        : 0.5 + Math.random() * 0.5;
      particles.push({
        angle: spreadAngle,
        speed: reducedMotion
          ? baseReach * (0.28 + Math.random() * 0.35)
          : baseReach * (0.65 + Math.random() * 1.15),
        dist: reducedMotion ? 16 + Math.random() * 34 : 4 + Math.random() * 18,
        driftY: -(12 + Math.random() * 26),
        size:
          kind === 'star'
            ? 4.2 + Math.random() * 5.6
            : kind === 'streak'
              ? 2.2 + Math.random() * 2.4
              : 2.0 + Math.random() * 3.4,
        color: palette[Math.floor(Math.random() * palette.length)],
        kind,
        twinklePhase: Math.random() * Math.PI * 2,
        twinkleSpeed: 10 + Math.random() * 10,
        life: maxLife,
        maxLife,
        drag: reducedMotion ? 4.5 : 2.35 + Math.random() * 1.2,
      });
    }

    let rafId = 0;
    let startTime = performance.now();
    let prevTime = startTime;

    const handleResize = () => {
      const next = resize();
      w = next.w;
      h = next.h;
    };
    window.addEventListener('resize', handleResize);

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
      prevTime = now;
      const elapsed = (now - startTime) / 1000;

      ctx.clearRect(0, 0, w, h);

      if (elapsed >= totalDuration) {
        setDone(true);
        return;
      }

      const cx = w * 0.5;
      const cy = h * 0.5;
      const maxRadius = Math.hypot(cx, cy);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // 1. Centered radiant light flash bloom (rapid rise, smooth golden decay)
      const flashDur = reducedMotion ? 0.48 : 0.56;
      if (elapsed < flashDur) {
        const ft = elapsed / flashDur;
        const rise = Math.min(1, elapsed / 0.065);
        const decay = Math.pow(1 - ft, 1.85);
        const flashStrength = rise * decay * (reducedMotion ? 0.36 : 0.72);
        const bloomRadius = Math.max(220, Math.min(w, h) * (0.48 + ft * 0.34));

        const flashGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, bloomRadius);
        flashGrad.addColorStop(0, `rgba(255, 255, 255, ${(flashStrength * 0.98).toFixed(3)})`);
        flashGrad.addColorStop(0.22, `rgba(254, 249, 195, ${(flashStrength * 0.78).toFixed(3)})`);
        flashGrad.addColorStop(0.52, `rgba(250, 204, 21, ${(flashStrength * 0.36).toFixed(3)})`);
        flashGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = flashGrad;
        ctx.fillRect(0, 0, w, h);

        // Soft full-viewport golden-white sheen on the initial peak
        if (!reducedMotion && elapsed < 0.24) {
          const veilAlpha = Math.pow(1 - elapsed / 0.24, 2) * 0.24;
          ctx.fillStyle = `rgba(254, 249, 195, ${veilAlpha.toFixed(3)})`;
          ctx.fillRect(0, 0, w, h);
        }
      }

      // 2. Rotating golden sunburst rays emanating from screen center
      if (!reducedMotion && elapsed < 0.76) {
        const rt = elapsed / 0.76;
        const rayAlpha = Math.sin(Math.min(1, rt * 4) * (Math.PI * 0.5)) * Math.pow(1 - rt, 1.65) * 0.34;
        const rayLen = maxRadius * (0.55 + rt * 0.35);
        const rayCount = 10;
        const baseRot = elapsed * 0.55;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(baseRot);
        for (let i = 0; i < rayCount; i++) {
          const angle = (i / rayCount) * Math.PI * 2;
          const halfSpread = i % 2 === 0 ? 0.085 : 0.052;
          const len = i % 2 === 0 ? rayLen : rayLen * 0.76;
          const rayGrad = ctx.createLinearGradient(0, 0, Math.cos(angle) * len, Math.sin(angle) * len);
          rayGrad.addColorStop(0, `rgba(255, 255, 255, ${(rayAlpha * 1.15).toFixed(3)})`);
          rayGrad.addColorStop(0.35, `rgba(253, 224, 71, ${(rayAlpha * 0.75).toFixed(3)})`);
          rayGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');

          ctx.fillStyle = rayGrad;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(angle - halfSpread) * len, Math.sin(angle - halfSpread) * len);
          ctx.lineTo(Math.cos(angle + halfSpread) * len, Math.sin(angle + halfSpread) * len);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // 3. Expanding luminous halo shockwave rings
      const ringDur = reducedMotion ? 0.44 : 0.64;
      if (elapsed < ringDur) {
        const pt = elapsed / ringDur;
        const easeOut = 1 - Math.pow(1 - pt, 3);
        const ringR = 14 + easeOut * Math.min(w, h) * (reducedMotion ? 0.34 : 0.56);
        const ringAlpha = Math.pow(1 - pt, 1.55) * (reducedMotion ? 0.42 : 0.85);

        ctx.beginPath();
        ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(254, 249, 195, ${ringAlpha.toFixed(3)})`;
        ctx.lineWidth = Math.max(1.2, (1 - pt) * (reducedMotion ? 3.5 : 7));
        ctx.stroke();

        if (!reducedMotion && elapsed > 0.06) {
          const pt2 = Math.min(1, (elapsed - 0.06) / (ringDur - 0.06));
          const easeOut2 = 1 - Math.pow(1 - pt2, 2.6);
          const ringR2 = 8 + easeOut2 * Math.min(w, h) * 0.42;
          const ringAlpha2 = Math.pow(1 - pt2, 1.65) * 0.58;
          ctx.beginPath();
          ctx.arc(cx, cy, ringR2, 0, Math.PI * 2);
          ctx.strokeStyle = accentColor;
          ctx.globalAlpha = ringAlpha2;
          ctx.lineWidth = Math.max(1, (1 - pt2) * 4);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }

      // 4. Radiating twinkling light particles from screen center
      for (const p of particles) {
        p.life -= dt;
        if (p.life <= 0) continue;

        p.speed *= Math.exp(-p.drag * dt);
        p.dist += p.speed * dt;

        const lifeRatio = Math.max(0, p.life / p.maxLife);
        const fadeIn = Math.min(1, (p.maxLife - p.life) / 0.06);
        const twinkle = reducedMotion
          ? 0.85
          : 0.65 + 0.35 * Math.sin(elapsed * p.twinkleSpeed + p.twinklePhase);
        const alpha = fadeIn * Math.pow(lifeRatio, 1.15) * twinkle;

        const age = p.maxLife - p.life;
        const px = cx + Math.cos(p.angle) * p.dist;
        const py = cy + Math.sin(p.angle) * p.dist + p.driftY * age;

        ctx.globalAlpha = Math.min(1, alpha);
        ctx.fillStyle = p.color;

        if (p.kind === 'star') {
          const r = p.size * (0.55 + 0.45 * lifeRatio);
          drawFourPointStar(ctx, px, py, r, r * 0.32, elapsed * 2.2 + p.twinklePhase);
        } else if (p.kind === 'streak') {
          const tailLen = Math.max(6, Math.min(28, p.speed * 0.065));
          const tx = px - Math.cos(p.angle) * tailLen;
          const ty = py - Math.sin(p.angle) * tailLen;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = Math.max(1.2, p.size * lifeRatio);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(px, py);
          ctx.stroke();
        } else {
          const r = p.size * (0.45 + 0.55 * lifeRatio);
          const glow = ctx.createRadialGradient(px, py, 0, px, py, r * 2.4);
          glow.addColorStop(0, '#FFFFFF');
          glow.addColorStop(0.4, p.color);
          glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(px, py, r * 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
    };
  }, [accentColor, triggerKey]);

  if (done) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-50 w-full h-full"
    />
  );
}
