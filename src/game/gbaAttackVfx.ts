export type GbaProjectileKind =
  | 'electric'
  | 'electric_line'
  | 'fire'
  | 'grass'
  | 'water'
  | 'normal'
  | 'aura'
  | 'psychic'
  | 'ghost'
  | 'ice'
  | 'dark'
  | 'bug'
  | 'dragon'
  | 'bone'
  | 'feather_dagger'
  | 'mud_splat'
  | 'light_orb'
  | 'water_shuriken'
  | 'iron_spike'
  | 'electric_orb';

/**
 * Crisp pixel-art Gen-3 GBA attack VFX renderer inspired by classic Pokémon attack sprite sheets.
 * Every sprite uses snapped integer pixel rects for authentic handheld readability at 60fps.
 */

export function drawGbaProjectile(
  ctx: CanvasRenderingContext2D,
  kind: GbaProjectileKind,
  spinAngle: number,
  animTime: number
): void {
  const frame = Math.floor(animTime * 14) % 2;

  switch (kind) {
    case 'bone': {
      // Classic outlined GBA Bonemerang bone
      ctx.rotate(spinAngle);
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(-13, -5, 26, 10);
      ctx.fillRect(-15, -8, 8, 7);
      ctx.fillRect(-15, 1, 8, 7);
      ctx.fillRect(7, -8, 8, 7);
      ctx.fillRect(7, 1, 8, 7);

      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(-11, -3, 22, 6);
      ctx.fillRect(-13, -6, 5, 5);
      ctx.fillRect(-13, 1, 5, 5);
      ctx.fillRect(8, -6, 5, 5);
      ctx.fillRect(8, 1, 5, 5);

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-10, -2, 20, 3);
      ctx.fillRect(-12, -5, 3, 3);
      ctx.fillRect(9, -5, 3, 3);
      break;
    }

    case 'fire': {
      // Multi-frame GBA roaring fireball / Ember flame
      ctx.rotate(spinAngle);
      // Trailing embers
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(-16 - frame * 2, -4, 6, 8);
      ctx.fillRect(-10, -8, 16, 16);
      ctx.fillRect(4, -6, 8, 12);
      ctx.fillRect(10, -3, 4, 6);

      ctx.fillStyle = '#F97316';
      ctx.fillRect(-12, -5 + frame, 6, 10 - frame * 2);
      ctx.fillRect(-8, -6, 16, 12);
      ctx.fillRect(6, -4, 5, 8);

      ctx.fillStyle = '#FACC15';
      ctx.fillRect(-5, -4, 12, 8);
      ctx.fillRect(4, -2, 4, 4);

      ctx.fillStyle = '#FEF9C3';
      ctx.fillRect(-1, -2, 6, 4);
      break;
    }

    case 'dragon': {
      // Blazing diagonal GBA Fire-Blast / Dragon-Breath comet
      ctx.rotate(spinAngle);
      ctx.fillStyle = '#7F1D1D';
      ctx.fillRect(-18, -6, 28, 12);
      ctx.fillRect(8, -4, 6, 8);
      ctx.fillStyle = '#EA580C';
      ctx.fillRect(-15, -4 + (frame ? 1 : -1), 10, 8);
      ctx.fillRect(-8, -5, 18, 10);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(-4, -3, 14, 6);
      ctx.fillStyle = '#FEF9C3';
      ctx.fillRect(2, -2, 7, 4);
      // Violet dragon energy trail pixels
      ctx.fillStyle = '#C084FC';
      ctx.fillRect(-20, -2, 4, 4);
      ctx.fillRect(-14, -8, 3, 3);
      ctx.fillRect(-14, 5, 3, 3);
      break;
    }

    case 'water': {
      // Glossy GBA Water Pulse / Bubble with specular highlight
      ctx.fillStyle = '#0C4A6E';
      ctx.fillRect(-6, -10, 12, 20);
      ctx.fillRect(-10, -6, 20, 12);
      ctx.fillRect(-8, -8, 16, 16);

      ctx.fillStyle = '#0284C7';
      ctx.fillRect(-5, -8, 10, 16);
      ctx.fillRect(-8, -5, 16, 10);

      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(-6, -6, 12, 12);

      // Glossy pixel crescent reflection
      ctx.fillStyle = '#BAE6FD';
      ctx.fillRect(-5, -6, 6, 3);
      ctx.fillRect(-6, -4, 3, 4);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-4, -5, 3, 2);

      // Spinning bubble droplet accents
      const orbit = animTime * 10;
      ctx.fillStyle = '#7DD3FC';
      ctx.fillRect(Math.round(Math.cos(orbit) * 11) - 1, Math.round(Math.sin(orbit) * 11) - 1, 3, 3);
      break;
    }

    case 'electric': {
      // Jagged GBA Shock-Wave / Spark pixel bolt with electric violet halo
      ctx.rotate(spinAngle);
      ctx.fillStyle = 'rgba(168, 85, 247, 0.5)';
      ctx.fillRect(-14, -7, 28, 14);

      ctx.fillStyle = '#CA8A04';
      ctx.fillRect(-13, -3, 9, 6);
      ctx.fillRect(-5, -6 + frame * 2, 10, 7);
      ctx.fillRect(4, -2 - frame, 10, 6);

      ctx.fillStyle = '#FACC15';
      ctx.fillRect(-12, -2, 8, 4);
      ctx.fillRect(-4, -5 + frame * 2, 9, 5);
      ctx.fillRect(4, -1 - frame, 9, 4);

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-10, -1, 6, 2);
      ctx.fillRect(-2, -3 + frame * 2, 6, 2);
      ctx.fillRect(5, 0 - frame, 7, 2);
      break;
    }

    case 'electric_line': {
      // High-velocity straight-line piercing electric shock lance (Mareep)
      ctx.rotate(spinAngle);
      const jitter = frame === 0 ? -1.5 : 1.5;

      // Outer violet-amber plasma sheath along the straight line
      ctx.fillStyle = 'rgba(139, 92, 246, 0.45)';
      ctx.beginPath();
      ctx.roundRect(-26, -7, 52, 14, 7);
      ctx.fill();

      // Golden straight shock lance body
      ctx.fillStyle = '#EAB308';
      ctx.beginPath();
      ctx.moveTo(-24, -3);
      ctx.lineTo(14, -5);
      ctx.lineTo(26, 0);
      ctx.lineTo(14, 5);
      ctx.lineTo(-24, 3);
      ctx.closePath();
      ctx.fill();

      // Crackling stepped lightning spine
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-22, 0);
      ctx.lineTo(-10, -3 * jitter);
      ctx.lineTo(0, 3 * jitter);
      ctx.lineTo(12, -2 * jitter);
      ctx.lineTo(23, 0);
      ctx.stroke();

      // White-hot linear beam core
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-18, -1.5, 39, 3);
      ctx.beginPath();
      ctx.arc(21, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'feather_dagger': {
      // Sleek Brawl-Stars Crow-inspired aerodynamic steel-blue feather dagger (Rookidee)
      ctx.rotate(spinAngle);

      // Subtle wind slipstream trail behind the quill
      ctx.fillStyle = 'rgba(125, 211, 252, 0.36)';
      ctx.beginPath();
      ctx.moveTo(-22, 0);
      ctx.lineTo(-4, -5.5);
      ctx.lineTo(-4, 5.5);
      ctx.closePath();
      ctx.fill();

      // Dark navy steel outline silhouette
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.moveTo(16, 0);
      ctx.lineTo(2, -6.5);
      ctx.lineTo(-10, -4);
      ctx.lineTo(-15, 0);
      ctx.lineTo(-10, 4);
      ctx.lineTo(2, 6.5);
      ctx.closePath();
      ctx.fill();

      // Cobalt/sky feather blade body
      ctx.fillStyle = '#2563EB';
      ctx.beginPath();
      ctx.moveTo(13.5, 0);
      ctx.lineTo(2, -4.6);
      ctx.lineTo(-9, -2.6);
      ctx.lineTo(-12.5, 0);
      ctx.lineTo(-9, 2.6);
      ctx.lineTo(2, 4.6);
      ctx.closePath();
      ctx.fill();

      // Bright cyan cutting upper bevel
      ctx.fillStyle = '#7DD3FC';
      ctx.beginPath();
      ctx.moveTo(13, 0);
      ctx.lineTo(2, -3.5);
      ctx.lineTo(-8, -1.8);
      ctx.lineTo(1, 0);
      ctx.closePath();
      ctx.fill();

      // Razor white-silver central quill spine & gleaming tip
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(-10, -0.9, 20, 1.8);
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(-13, -1.5, 4, 3);
      break;
    }

    case 'grass': {
      // Spinning GBA Razor Leaf pixel sprite
      ctx.rotate(spinAngle + animTime * 11);
      ctx.fillStyle = '#14532D';
      ctx.fillRect(-12, -2, 24, 4);
      ctx.fillRect(-8, -5, 16, 10);
      ctx.fillRect(-4, -7, 8, 14);

      ctx.fillStyle = '#16A34A';
      ctx.fillRect(-10, -1, 20, 2);
      ctx.fillRect(-6, -4, 12, 8);
      ctx.fillRect(-3, -5, 6, 10);

      ctx.fillStyle = '#4ADE80';
      ctx.fillRect(-6, -3, 10, 3);
      ctx.fillStyle = '#DCFCE7';
      ctx.fillRect(-4, -1, 10, 2);
      break;
    }

    case 'bug': {
      // Curved GBA X-Scissor / Fury Cutter lime scythe crescent
      ctx.rotate(spinAngle);
      ctx.fillStyle = '#14532D';
      ctx.fillRect(-6, -12, 10, 5);
      ctx.fillRect(0, -9, 10, 6);
      ctx.fillRect(4, -3, 9, 6);
      ctx.fillRect(0, 3, 10, 6);
      ctx.fillRect(-6, 7, 10, 5);

      ctx.fillStyle = '#22C55E';
      ctx.fillRect(-4, -10, 8, 3);
      ctx.fillRect(2, -7, 7, 5);
      ctx.fillRect(5, -2, 6, 4);
      ctx.fillRect(2, 2, 7, 5);
      ctx.fillRect(-4, 7, 8, 3);

      ctx.fillStyle = '#ECFCCB';
      ctx.fillRect(3, -6, 4, 12);
      ctx.fillRect(7, -2, 3, 4);
      break;
    }

    case 'ice': {
      // Faceted GBA Ice Shard / Ice Cube crystal
      ctx.rotate(spinAngle);
      ctx.fillStyle = '#1E3A8A';
      ctx.fillRect(-12, -3, 24, 6);
      ctx.fillRect(-7, -7, 14, 14);
      ctx.fillRect(-3, -9, 6, 18);

      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(-10, -2, 20, 4);
      ctx.fillRect(-5, -5, 10, 10);

      ctx.fillStyle = '#BAE6FD';
      ctx.fillRect(-4, -5, 6, 5);
      ctx.fillRect(2, -2, 6, 3);

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-2, -4, 3, 3);
      ctx.fillRect(5, -1, 3, 2);
      break;
    }

    case 'ghost': {
      // GBA Shadow Ball swirling dark-violet orb
      ctx.fillStyle = '#2E1065';
      ctx.fillRect(-7, -11, 14, 22);
      ctx.fillRect(-11, -7, 22, 14);
      ctx.fillRect(-9, -9, 18, 18);

      ctx.fillStyle = '#7E22CE';
      ctx.fillRect(-8, -6, 16, 12);
      ctx.fillRect(-6, -8, 12, 16);

      // Pitch-black shadow core
      ctx.fillStyle = '#09090B';
      ctx.fillRect(-5, -5, 10, 10);

      // Orbiting magenta spectral sparks
      const a = animTime * 9;
      ctx.fillStyle = '#E879F9';
      ctx.fillRect(Math.round(Math.cos(a) * 8) - 2, Math.round(Math.sin(a) * 8) - 2, 4, 4);
      ctx.fillRect(
        Math.round(Math.cos(a + Math.PI) * 8) - 2,
        Math.round(Math.sin(a + Math.PI) * 8) - 2,
        4,
        4
      );
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-2, -2, 3, 3);
      break;
    }

    case 'psychic': {
      // Iconic Gen-3 GBA Psybeam / Confusion shimmering dual-tone ring
      ctx.rotate(spinAngle);
      ctx.fillStyle = '#0F766E';
      ctx.fillRect(-5, -12, 10, 24);
      ctx.fillRect(-9, -8, 18, 16);

      ctx.fillStyle = '#2DD4BF';
      ctx.fillRect(-3, -10, 6, 20);
      ctx.fillRect(-7, -6, 14, 12);

      // Hollow psychic ring center tinted rose-pink
      ctx.fillStyle = '#F472B6';
      ctx.fillRect(-3, -6, 6, 12);
      ctx.fillStyle = '#101D1A';
      ctx.fillRect(-2, -4, 4, 8);

      // Glint sparkles
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(2, -9, 3, 3);
      ctx.fillRect(-5, 6, 3, 3);
      break;
    }

    case 'aura': {
      // GBA Aura Sphere sapphire energy orb with 4-point star flare
      ctx.fillStyle = '#1E3A8A';
      ctx.fillRect(-7, -10, 14, 20);
      ctx.fillRect(-10, -7, 20, 14);
      ctx.fillStyle = '#2563EB';
      ctx.fillRect(-6, -8, 12, 16);
      ctx.fillRect(-8, -6, 16, 12);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(-5, -5, 10, 10);
      // 4-point pixel star shine
      ctx.fillStyle = '#EFF6FF';
      ctx.fillRect(-1, -7 - frame, 2, 14 + frame * 2);
      ctx.fillRect(-7 - frame, -1, 14 + frame * 2, 2);
      ctx.fillRect(-3, -3, 6, 6);
      break;
    }

    case 'dark': {
      // GBA Night Slash / Dark Pulse crimson-outlined pitch-black diagonal slash
      ctx.rotate(spinAngle);
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(-14, -5, 28, 10);
      ctx.fillRect(-10, -7, 20, 14);

      ctx.fillStyle = '#09090B';
      ctx.fillRect(-11, -3, 22, 6);
      ctx.fillRect(-8, -5, 16, 10);

      ctx.fillStyle = '#FCA5A5';
      ctx.fillRect(-10, -5, 18, 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(4, -2, 6, 3);
      break;
    }

    case 'mud_splat': {
      // Comedic GBA Slakoth brown splat glob with swirl highlight & droplets
      ctx.rotate(spinAngle);
      // Dark outline
      ctx.fillStyle = '#291508';
      ctx.fillRect(-10, -7, 20, 14);
      ctx.fillRect(-7, -10, 14, 20);
      ctx.fillRect(-4, -12, 8, 4);
      // Main brown body
      ctx.fillStyle = '#78350F';
      ctx.fillRect(-8, -5, 16, 10);
      ctx.fillRect(-5, -8, 10, 16);
      ctx.fillRect(-3, -10, 6, 4);
      // Warm lighter brown swirl ridges
      ctx.fillStyle = '#A16207';
      ctx.fillRect(-6, -3, 12, 5);
      ctx.fillRect(-3, -7, 6, 4);
      ctx.fillStyle = '#D97706';
      ctx.fillRect(-3, -5, 5, 2);
      // Flying trailing splat droplets
      ctx.fillStyle = '#78350F';
      ctx.fillRect(-15 - frame * 2, -4, 4, 3);
      ctx.fillRect(-14, 3 + frame, 3, 3);
      break;
    }

    case 'light_orb': {
      // Pure radiant golden-white orb of celestial light (Arceus basic attack)
      const pulse = 1 + Math.sin(animTime * 22) * 0.1;
      const haloR = 15 * pulse;

      // Soft celestial gold outer radiance
      const halo = ctx.createRadialGradient(0, 0, 3, 0, 0, haloR);
      halo.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
      halo.addColorStop(0.45, 'rgba(254, 240, 138, 0.72)');
      halo.addColorStop(0.8, 'rgba(250, 204, 21, 0.28)');
      halo.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, haloR, 0, Math.PI * 2);
      ctx.fill();

      // Thin golden Arceus ring accent
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
      ctx.stroke();

      // Brilliant pure-white light sphere core
      ctx.fillStyle = '#FEF9C3';
      ctx.beginPath();
      ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
      ctx.fill();

      // Rotating 4-point divine glint cross
      ctx.save();
      ctx.rotate(animTime * 5.5);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-1.2, -12, 2.4, 24);
      ctx.fillRect(-12, -1.2, 24, 2.4);
      ctx.restore();
      break;
    }

    case 'water_shuriken': {
      // Crisp spinning 4-blade aqua ninja star (Froakie / Greninja Water Shuriken)
      ctx.rotate(spinAngle + animTime * 16);

      // Soft hydro-spin aura ring
      ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
      ctx.beginPath();
      ctx.arc(0, 0, 12.5, 0, Math.PI * 2);
      ctx.fill();

      // 4 sharp ninja blades with deep navy outline + vivid cyan edge + white gleam
      for (let b = 0; b < 4; b++) {
        ctx.save();
        ctx.rotate((b * Math.PI) / 2);

        // Dark hydro outline
        ctx.fillStyle = '#0C4A6E';
        ctx.beginPath();
        ctx.moveTo(0, -13);
        ctx.lineTo(4.2, -3.5);
        ctx.lineTo(-2.5, -2.5);
        ctx.closePath();
        ctx.fill();

        // Bright cyan water blade
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.moveTo(0, -11.4);
        ctx.lineTo(3.2, -3.6);
        ctx.lineTo(-1.6, -2.8);
        ctx.closePath();
        ctx.fill();

        // Specular foam highlight along cutting edge
        ctx.fillStyle = '#E0F2FE';
        ctx.beginPath();
        ctx.moveTo(0, -10.5);
        ctx.lineTo(1.7, -4.4);
        ctx.lineTo(0, -4.0);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
      }

      // Shuriken center hub
      ctx.fillStyle = '#0284C7';
      ctx.beginPath();
      ctx.arc(0, 0, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F0F9FF';
      ctx.beginPath();
      ctx.arc(0, 0, 1.8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'iron_spike': {
      // Forged jagged metallic iron spike (Aron / Lairon / Aggron — Espinhos de Ferro)
      ctx.rotate(spinAngle);

      // Subtle steel velocity wake behind the spike
      ctx.fillStyle = 'rgba(148, 163, 184, 0.34)';
      ctx.beginPath();
      ctx.moveTo(-16, 0);
      ctx.lineTo(-5, -4.4);
      ctx.lineTo(-5, 4.4);
      ctx.closePath();
      ctx.fill();

      // Dark gunmetal forged outline silhouette
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.moveTo(14.5, 0);
      ctx.lineTo(1.5, -5.8);
      ctx.lineTo(-4.5, -3.2);
      ctx.lineTo(-11.5, -4.4);
      ctx.lineTo(-8.2, 0);
      ctx.lineTo(-11.5, 4.4);
      ctx.lineTo(-4.5, 3.2);
      ctx.lineTo(1.5, 5.8);
      ctx.closePath();
      ctx.fill();

      // Solid steel core body
      ctx.fillStyle = '#94A3B8';
      ctx.beginPath();
      ctx.moveTo(12.4, 0);
      ctx.lineTo(1.4, -4.3);
      ctx.lineTo(-4.2, -2.1);
      ctx.lineTo(-9.2, -2.9);
      ctx.lineTo(-6.6, 0);
      ctx.lineTo(-9.2, 2.9);
      ctx.lineTo(-4.2, 2.1);
      ctx.lineTo(1.4, 4.3);
      ctx.closePath();
      ctx.fill();

      // Razor bright silver upper bevel highlight
      ctx.fillStyle = '#F1F5F9';
      ctx.beginPath();
      ctx.moveTo(11.6, 0);
      ctx.lineTo(1.4, -3.5);
      ctx.lineTo(-5.8, -1.3);
      ctx.lineTo(11.6, 0);
      ctx.closePath();
      ctx.fill();

      // Riveted iron collar detail + glint
      ctx.fillStyle = '#475569';
      ctx.fillRect(-3, -2, 2.4, 4);
      ctx.fillStyle = frame === 0 ? '#FFFFFF' : '#E2E8F0';
      ctx.fillRect(4, -1.2, 4.5, 1.4);
      break;
    }

    case 'electric_orb': {
      // Crackling plasma electric ball (Magnemite — Bola Elétrica)
      const pulse = 1 + Math.sin(animTime * 28) * 0.08;
      ctx.scale(pulse, pulse);

      // Outer magnetic-blue corona
      ctx.fillStyle = 'rgba(56, 189, 248, 0.34)';
      ctx.beginPath();
      ctx.arc(0, 0, 12.5, 0, Math.PI * 2);
      ctx.fill();

      // Dark voltage outline
      ctx.fillStyle = '#1E3A8A';
      ctx.beginPath();
      ctx.arc(0, 0, 9.6, 0, Math.PI * 2);
      ctx.fill();

      // Electric gold plasma body
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(0, 0, 7.6, 0, Math.PI * 2);
      ctx.fill();

      // Bright lemon inner ring
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
      ctx.fill();

      // White-hot core
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-1, -1, 3, 0, Math.PI * 2);
      ctx.fill();

      // Orbiting crackling arcs around the electric ball
      ctx.strokeStyle = frame === 0 ? '#7DD3FC' : '#FEF9C3';
      ctx.lineWidth = 1.8;
      for (let i = 0; i < 3; i++) {
        const a = animTime * 15 + (i * Math.PI * 2) / 3;
        const r1 = 8.4;
        const r2 = 12.4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
        ctx.lineTo(Math.cos(a + 0.32) * r2, Math.sin(a + 0.32) * r2);
        ctx.lineTo(Math.cos(a + 0.65) * r1, Math.sin(a + 0.65) * r1);
        ctx.stroke();
      }
      break;
    }

    case 'normal':
    default: {
      // Classic GBA Swift golden pixel star
      ctx.rotate(spinAngle + animTime * 7);
      ctx.fillStyle = '#92400E';
      ctx.fillRect(-3, -11, 6, 22);
      ctx.fillRect(-11, -3, 22, 6);
      ctx.fillRect(-7, -7, 14, 14);

      ctx.fillStyle = '#FACC15';
      ctx.fillRect(-2, -9, 4, 18);
      ctx.fillRect(-9, -2, 18, 4);
      ctx.fillRect(-5, -5, 10, 10);

      ctx.fillStyle = '#FEF9C3';
      ctx.fillRect(-3, -3, 6, 6);
      ctx.fillRect(-1, -6, 2, 4);
      break;
    }
  }
}

/**
 * Iconic Gen-3 GBA Will-O-Wisp spectral purple/magenta flickering flame (from right side of 3860.png).
 */
export function drawGbaWillOWisp(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  animTime: number,
  index: number
): void {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const flicker = Math.floor(animTime * 12 + index * 2) % 3;
  const tipOffset = flicker === 0 ? -2 : flicker === 1 ? 0 : 2;

  ctx.save();
  // Soft ghostly aura glow
  ctx.fillStyle = 'rgba(168, 85, 247, 0.28)';
  ctx.beginPath();
  ctx.arc(rx, ry, 14, 0, Math.PI * 2);
  ctx.fill();

  // Dark violet outline
  ctx.fillStyle = '#3B0764';
  ctx.fillRect(rx - 6, ry - 4, 12, 12);
  ctx.fillRect(rx - 4 + tipOffset, ry - 10, 8, 7);
  ctx.fillRect(rx - 2 + tipOffset, ry - 13, 4, 4);

  // Mid spectral purple flame
  ctx.fillStyle = '#9333EA';
  ctx.fillRect(rx - 5, ry - 3, 10, 10);
  ctx.fillRect(rx - 3 + tipOffset, ry - 9, 6, 7);

  // Bright magenta flame core
  ctx.fillStyle = '#E879F9';
  ctx.fillRect(rx - 3, ry - 2, 6, 8);
  ctx.fillRect(rx - 2 + tipOffset, ry - 7, 4, 5);

  // White-hot ghostly center
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(rx - 2, ry, 4, 4);
  ctx.restore();
}

/**
 * Iconic Gen-3 GBA Draco Meteor / Rock Blast molten falling boulder with magma cracks.
 */
export function drawGbaMeteor(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  progress: number,
  animTime: number
): void {
  const p = Math.max(0, Math.min(1, progress));
  ctx.save();

  // Ground impact zone ring
  ctx.fillStyle = `rgba(249, 115, 22, ${0.14 + p * 0.22})`;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#FB923C';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, radius * p, 0, Math.PI * 2);
  ctx.stroke();

  // Falling molten rock from top-right to target (x, y)
  const dropDist = (1 - p) * 210;
  const mx = Math.round(x + dropDist * 0.42);
  const my = Math.round(y - dropDist);

  // Blazing comet trail behind boulder
  const trailLen = 28;
  ctx.fillStyle = 'rgba(234, 88, 12, 0.72)';
  ctx.fillRect(mx + 4, my - trailLen, 10, 22);
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(mx + 6, my - trailLen + 6, 6, 16);

  // Pixel molten boulder silhouette (matches center column rocks of 3860.png)
  ctx.fillStyle = '#431407';
  ctx.fillRect(mx - 12, my - 10, 24, 20);
  ctx.fillRect(mx - 9, my - 13, 18, 26);

  ctx.fillStyle = '#78350F';
  ctx.fillRect(mx - 10, my - 8, 20, 16);
  ctx.fillRect(mx - 7, my - 11, 14, 22);

  // Glowing lava fissures
  const pulse = Math.floor(animTime * 16) % 2 === 0;
  ctx.fillStyle = '#F97316';
  ctx.fillRect(mx - 6, my - 4, 12, 4);
  ctx.fillRect(mx - 2, my - 8, 4, 14);
  ctx.fillStyle = pulse ? '#FEF08A' : '#FACC15';
  ctx.fillRect(mx - 3, my - 3, 6, 4);
  ctx.fillRect(mx - 1, my - 6, 2, 9);

  ctx.restore();
}

/**
 * Authentic Gen-3 GBA Thunderbolt stepped lightning strike with electric purple discharge halo.
 */
export function drawGbaLightningBolt(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  alpha: number
): void {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

  const segments = 6;
  const pts: Array<{ x: number; y: number }> = [{ x: x1, y: y1 }];
  for (let i = 1; i < segments; i++) {
    const t = i / segments;
    const jitter = (i % 2 === 0 ? 1 : -1) * (10 + (i % 3) * 4);
    pts.push({
      x: Math.round(x1 + (x2 - x1) * t + jitter),
      y: Math.round(y1 + (y2 - y1) * t),
    });
  }
  pts.push({ x: x2, y: y2 });

  const trace = () => {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.stroke();
  };

  // Outer violet plasma aura (as seen in 3860.png Thunderbolt sprite)
  ctx.strokeStyle = 'rgba(168, 85, 247, 0.72)';
  ctx.lineWidth = 10;
  ctx.lineJoin = 'miter';
  trace();

  // Mid bright yellow lightning bolt
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 5;
  trace();

  // Blinding white core
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  trace();

  // Impact ground starburst at target (x2, y2)
  const gx = Math.round(x2);
  const gy = Math.round(y2);
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(gx - 12, gy - 3, 24, 6);
  ctx.fillRect(gx - 3, gy - 12, 6, 24);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(gx - 6, gy - 2, 12, 4);
  ctx.fillRect(gx - 2, gy - 6, 4, 12);

  ctx.restore();
}

/**
 * Classic GBA jagged explosion starburst & expanding shock ring (matches center impact bursts in 3860.png).
 */
export function drawGbaExplosionRing(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  alpha: number
): void {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  const rx = Math.round(x);
  const ry = Math.round(y);

  // Outer segmented pixel burst ring
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2, 4 * alpha);
  ctx.setLineDash([8, 4]);
  ctx.beginPath();
  ctx.arc(rx, ry, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // 8-point GBA pixel spark spikes along perimeter
  const spikes = 8;
  const spikeSize = Math.max(3, Math.round(6 * alpha));
  ctx.fillStyle = alpha > 0.55 ? '#FEF9C3' : color;
  for (let i = 0; i < spikes; i++) {
    const a = (i * Math.PI * 2) / spikes;
    const sx = Math.round(rx + Math.cos(a) * radius);
    const sy = Math.round(ry + Math.sin(a) * radius);
    ctx.fillRect(sx - Math.floor(spikeSize / 2), sy - Math.floor(spikeSize / 2), spikeSize, spikeSize);
  }

  ctx.restore();
}

/**
 * Crisp GBA dark-crimson enemy projectile orb.
 */
export function drawGbaEnemyOrb(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  animTime: number
): void {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const r = Math.max(5, Math.round(radius));
  const pulse = Math.floor(animTime * 12) % 2;

  ctx.save();
  ctx.fillStyle = '#4C0519';
  ctx.fillRect(rx - r, ry - r + 2, r * 2, r * 2 - 4);
  ctx.fillRect(rx - r + 2, ry - r, r * 2 - 4, r * 2);

  ctx.fillStyle = color;
  ctx.fillRect(rx - r + 2, ry - r + 2, r * 2 - 4, r * 2 - 4);

  ctx.fillStyle = pulse ? '#FFE4E6' : '#FECDD3';
  ctx.fillRect(rx - 2, ry - 2, 4, 4);
  ctx.restore();
}

/**
 * Crisp GBA crackling electric projectile bolt fired by electric enemies (Magnemite).
 */
export function drawGbaEnemyElectricProjectile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  radius: number,
  animTime: number
): void {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const frame = Math.floor(animTime * 16) % 2;
  const scale = Math.max(0.85, radius / 8);

  ctx.save();
  ctx.translate(rx, ry);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  // Dark amber-slate outline for crisp readability on grass/clearing floors
  ctx.fillStyle = '#422006';
  ctx.fillRect(-11, -5, 22, 10);
  ctx.fillRect(-5, -7 + frame, 10, 13);

  // Outer electric gold jagged core
  ctx.fillStyle = '#EAB308';
  ctx.fillRect(-10, -3, 7, 6);
  ctx.fillRect(-4, -5 + frame * 2, 8, 6);
  ctx.fillRect(3, -2 - frame, 7, 5);

  // Bright yellow inner arc
  ctx.fillStyle = '#FEF08A';
  ctx.fillRect(-8, -2, 5, 4);
  ctx.fillRect(-3, -4 + frame * 2, 6, 4);
  ctx.fillRect(3, -1 - frame, 6, 3);

  // White-hot electric core
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(-5, -1, 4, 2);
  ctx.fillRect(1, -2 + frame, 5, 2);

  ctx.restore();
}

/**
 * High-impact GBA Critical Hit 8-ray golden-white starburst flare.
 */
export function drawGbaCritStarburst(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  alpha: number
): void {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  const rx = Math.round(x);
  const ry = Math.round(y);
  const s = Math.max(6, Math.round(size * (0.65 + (1 - alpha) * 0.7)));
  const diag = Math.round(s * 0.65);

  // Outer amber-crimson outline flash
  ctx.fillStyle = '#EA580C';
  ctx.fillRect(rx - s - 2, ry - 3, (s + 2) * 2, 6);
  ctx.fillRect(rx - 3, ry - s - 2, 6, (s + 2) * 2);

  // Bright gold cardinal rays
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(rx - s, ry - 2, s * 2, 4);
  ctx.fillRect(rx - 2, ry - s, 4, s * 2);

  // Diagonal rays
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(rx - diag, ry - diag);
  ctx.lineTo(rx + diag, ry + diag);
  ctx.moveTo(rx + diag, ry - diag);
  ctx.lineTo(rx - diag, ry + diag);
  ctx.stroke();

  // White-hot center core
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(rx - 4, ry - 4, 8, 8);
  ctx.restore();
}

/**
 * Razor-sharp white-gold diagonal impact slash flash for Critical Hits.
 */
export function drawGbaCritSlash(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  length: number,
  alpha: number
): void {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(angle);

  const half = Math.round(length * (0.7 + (1 - alpha) * 0.5));
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(-half, -3, half * 2, 6);
  ctx.fillStyle = '#FEF9C3';
  ctx.fillRect(-half + 2, -2, (half - 2) * 2, 4);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(-Math.round(half * 0.7), -1, Math.round(half * 1.4), 2);
  ctx.restore();
}

/**
 * Rising pixel Burn ('BRN') flame ember particle.
 */
export function drawGbaBurnFlameParticle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  alpha: number
): void {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  const rx = Math.round(x);
  const ry = Math.round(y);
  const s = Math.max(3, Math.round(size));

  // Red flame silhouette
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(rx - Math.floor(s * 0.6), ry - Math.floor(s * 0.5), Math.ceil(s * 1.2), s);
  ctx.fillRect(rx - Math.floor(s * 0.35), ry - s, Math.ceil(s * 0.7), Math.ceil(s * 0.6));

  // Orange inner body
  ctx.fillStyle = '#F97316';
  ctx.fillRect(rx - Math.floor(s * 0.4), ry - Math.floor(s * 0.4), Math.ceil(s * 0.8), Math.ceil(s * 0.8));

  // Yellow-white flame tip
  ctx.fillStyle = '#FEF08A';
  ctx.fillRect(rx - 1, ry - Math.floor(s * 0.3), 2, Math.max(2, Math.floor(s * 0.45)));
  ctx.restore();
}

/**
 * Crackling pixel Paralyze ('PAR') jagged electric spark particle.
 */
export function drawGbaParalyzeSpark(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  alpha: number
): void {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  const rx = Math.round(x);
  const ry = Math.round(y);
  const s = Math.max(4, Math.round(size));

  // Stepped jagged lightning spark
  ctx.strokeStyle = '#CA8A04';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(rx - s, ry - s * 0.5);
  ctx.lineTo(rx - 1, ry + 1);
  ctx.lineTo(rx + 2, ry - 2);
  ctx.lineTo(rx + s, ry + s * 0.5);
  ctx.stroke();

  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(rx - 2, ry - 2, 4, 4);
  ctx.restore();
}

/**
 * Faceted pixel Freeze ('FRZ') frost crystal particle.
 */
export function drawGbaFreezeCrystal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  alpha: number
): void {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  const rx = Math.round(x);
  const ry = Math.round(y);
  const s = Math.max(3, Math.round(size));

  ctx.fillStyle = '#0284C7';
  ctx.fillRect(rx - s, ry - 1, s * 2, 3);
  ctx.fillRect(rx - 1, ry - s, 3, s * 2);

  ctx.fillStyle = '#BAE6FD';
  ctx.fillRect(rx - Math.floor(s * 0.7), ry - Math.floor(s * 0.7), Math.ceil(s * 1.4), Math.ceil(s * 1.4));

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(rx - 1, ry - 1, 2, 2);
  ctx.restore();
}

/**
 * Rising pixel Poison ('PSN') violet bubble particle.
 */
export function drawGbaPoisonBubble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  alpha: number
): void {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  const rx = Math.round(x);
  const ry = Math.round(y);
  const s = Math.max(4, Math.round(size));
  const half = Math.floor(s / 2);

  ctx.fillStyle = '#581C87';
  ctx.fillRect(rx - half - 1, ry - half, s + 2, s);
  ctx.fillRect(rx - half, ry - half - 1, s, s + 2);

  ctx.fillStyle = '#A855F7';
  ctx.fillRect(rx - half, ry - half, s, s);

  ctx.fillStyle = '#F0ABFC';
  ctx.fillRect(rx - half + 1, ry - half + 1, Math.max(1, Math.floor(s * 0.4)), Math.max(1, Math.floor(s * 0.4)));
  ctx.restore();
}

/**
 * Translucent pixel GBA ice block overlay rendered over Frozen ('FRZ') enemies.
 */
export function drawGbaFreezeOverlay(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number
): void {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const r = Math.max(12, Math.round(radius));

  ctx.save();
  ctx.fillStyle = 'rgba(125, 211, 252, 0.34)';
  ctx.fillRect(rx - r + 2, ry - r + 2, (r - 2) * 2, (r - 2) * 2);

  ctx.strokeStyle = '#BAE6FD';
  ctx.lineWidth = 2;
  ctx.strokeRect(rx - r + 2, ry - r + 2, (r - 2) * 2, (r - 2) * 2);

  // Diagonal crystal highlight pixels
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.fillRect(rx - r + 5, ry - r + 5, 6, 3);
  ctx.fillRect(rx - r + 5, ry - r + 8, 3, 4);
  ctx.restore();
}

const CANVAS_STATUS_STYLE: Record<'brn' | 'par' | 'frz' | 'psn' | 'slp' | 'cnf', { code: string; bg: string; border: string }> = {
  brn: { code: 'BRN', bg: '#E06848', border: '#823420' },
  par: { code: 'PAR', bg: '#C8B818', border: '#746B0B' },
  frz: { code: 'FRZ', bg: '#70A8E8', border: '#385C8A' },
  psn: { code: 'PSN', bg: '#B058C8', border: '#6A2E7A' },
  slp: { code: 'SLP', bg: '#7E8AA2', border: '#334155' },
  cnf: { code: 'CNF', bg: '#EC4899', border: '#831843' },
};

const CANVAS_STATUS_STYLE_COLORBLIND: Record<
  'brn' | 'par' | 'frz' | 'psn' | 'slp' | 'cnf',
  { code: string; bg: string; border: string; text: string }
> = {
  brn: { code: 'BRN', bg: '#EA580C', border: '#FFEDD5', text: '#FFFFFF' },
  par: { code: 'PAR', bg: '#FACC15', border: '#713F12', text: '#0B1416' },
  frz: { code: 'FRZ', bg: '#0284C7', border: '#BAE6FD', text: '#FFFFFF' },
  psn: { code: 'PSN', bg: '#7E22CE', border: '#E9D5FF', text: '#FFFFFF' },
  slp: { code: 'SLP', bg: '#475569', border: '#CBD5E1', text: '#FFFFFF' },
  cnf: { code: 'CNF', bg: '#C026D3', border: '#F5D0FE', text: '#FFFFFF' },
};

/**
 * Renders crisp Gen-3 GBA pixel status badges ('BRN', 'PAR', 'FRZ', 'PSN', 'SLP', 'CNF') above afflicted enemies.
 */
export function drawGbaCanvasStatusBadges(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  statuses: Array<'brn' | 'par' | 'frz' | 'psn' | 'slp' | 'cnf'>,
  colorblindMode = false
): void {
  if (statuses.length === 0) return;

  const badgeW = 24;
  const badgeH = 11;
  const gap = 3;
  const totalW = statuses.length * badgeW + (statuses.length - 1) * gap;
  let startX = Math.round(x - totalW / 2);
  const topY = Math.round(y);

  ctx.save();
  ctx.font = '700 8px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (const st of statuses) {
    const meta = colorblindMode
      ? CANVAS_STATUS_STYLE_COLORBLIND[st]
      : { ...CANVAS_STATUS_STYLE[st], text: '#FFFFFF' };
    ctx.fillStyle = meta.border;
    ctx.fillRect(startX - 1, topY - 1, badgeW + 2, badgeH + 2);
    ctx.fillStyle = meta.bg;
    ctx.fillRect(startX, topY, badgeW, badgeH);
    if (meta.text !== '#0B1416') {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
      ctx.fillText(meta.code, startX + badgeW / 2 + 0.5, topY + badgeH / 2 + 1);
    }
    ctx.fillStyle = meta.text;
    ctx.fillText(meta.code, startX + badgeW / 2, topY + badgeH / 2 + 0.5);
    startX += badgeW + gap;
  }

  ctx.restore();
}

export type PlayerStatusVisualId = 'brn' | 'par' | 'frz' | 'psn' | 'slp' | 'cnf';

export interface PlayerStatusVisual {
  id: PlayerStatusVisualId;
  ratio: number; // 0..1 remaining duration
}

const PLAYER_STATUS_THEME: Record<
  PlayerStatusVisualId,
  {
    code: string;
    bg: string;
    bgHighlight: string;
    border: string;
    barColor: string;
    auraFill: string;
    auraStroke: string;
  }
> = {
  brn: {
    code: 'BRN',
    bg: '#DC4F26',
    bgHighlight: '#F97316',
    border: '#5C1B0B',
    barColor: '#FDE047',
    auraFill: 'rgba(249, 115, 22, 0.24)',
    auraStroke: 'rgba(251, 146, 60, 0.88)',
  },
  psn: {
    code: 'PSN',
    bg: '#9333EA',
    bgHighlight: '#C084FC',
    border: '#3B0764',
    barColor: '#E879F9',
    auraFill: 'rgba(168, 85, 247, 0.24)',
    auraStroke: 'rgba(216, 180, 254, 0.9)',
  },
  par: {
    code: 'PAR',
    bg: '#CA8A04',
    bgHighlight: '#FACC15',
    border: '#422006',
    barColor: '#FEF08A',
    auraFill: 'rgba(250, 204, 21, 0.24)',
    auraStroke: 'rgba(254, 240, 138, 0.92)',
  },
  slp: {
    code: 'SLP',
    bg: '#4F46E5',
    bgHighlight: '#818CF8',
    border: '#1E1B4B',
    barColor: '#C7D2FE',
    auraFill: 'rgba(129, 140, 248, 0.22)',
    auraStroke: 'rgba(199, 210, 254, 0.86)',
  },
  frz: {
    code: 'FRZ',
    bg: '#0284C7',
    bgHighlight: '#38BDF8',
    border: '#0C4A6E',
    barColor: '#BAE6FD',
    auraFill: 'rgba(56, 189, 248, 0.24)',
    auraStroke: 'rgba(186, 230, 253, 0.92)',
  },
  cnf: {
    code: 'CNF',
    bg: '#DB2777',
    bgHighlight: '#F472B6',
    border: '#500724',
    barColor: '#FDE047',
    auraFill: 'rgba(236, 72, 153, 0.22)',
    auraStroke: 'rgba(249, 168, 212, 0.88)',
  },
};

function drawPixelStatusIcon(
  ctx: CanvasRenderingContext2D,
  id: PlayerStatusVisualId,
  cx: number,
  cy: number
): void {
  const x = Math.round(cx);
  const y = Math.round(cy);

  switch (id) {
    case 'psn': {
      // Purple poison skull / toxic drop silhouette
      ctx.fillStyle = '#2E0A4F';
      ctx.fillRect(x - 4, y - 3, 8, 5);
      ctx.fillRect(x - 3, y - 4, 6, 7);
      ctx.fillRect(x - 2, y + 2, 4, 2);
      ctx.fillStyle = '#F0ABFC';
      ctx.fillRect(x - 3, y - 3, 6, 4);
      ctx.fillRect(x - 2, y + 1, 4, 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(x - 2, y - 3, 2, 1);
      // Tiny dark skull eyes
      ctx.fillStyle = '#3B0764';
      ctx.fillRect(x - 2, y - 1, 1, 2);
      ctx.fillRect(x + 1, y - 1, 1, 2);
      break;
    }
    case 'par': {
      // Crisp gold jagged lightning bolt
      ctx.fillStyle = '#422006';
      ctx.fillRect(x - 1, y - 5, 4, 4);
      ctx.fillRect(x - 4, y - 1, 8, 3);
      ctx.fillRect(x - 2, y + 1, 4, 4);
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(x, y - 4, 2, 3);
      ctx.fillRect(x - 3, y - 1, 6, 2);
      ctx.fillRect(x - 1, y + 1, 2, 3);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(x, y - 3, 1, 2);
      ctx.fillRect(x - 1, y, 2, 1);
      break;
    }
    case 'slp': {
      // Indigo crescent moon + tiny star
      ctx.fillStyle = '#1E1B4B';
      ctx.fillRect(x - 4, y - 4, 7, 8);
      ctx.fillStyle = '#E0E7FF';
      ctx.fillRect(x - 3, y - 3, 4, 1);
      ctx.fillRect(x - 4, y - 2, 3, 4);
      ctx.fillRect(x - 3, y + 2, 4, 1);
      ctx.fillStyle = '#4F46E5';
      ctx.fillRect(x - 1, y - 2, 3, 4);
      ctx.fillStyle = '#FDE047';
      ctx.fillRect(x + 2, y - 3, 2, 2);
      break;
    }
    case 'brn': {
      // Fiery flame silhouette
      ctx.fillStyle = '#5C1B0B';
      ctx.fillRect(x - 3, y - 2, 6, 6);
      ctx.fillRect(x - 2, y - 4, 4, 3);
      ctx.fillStyle = '#FDBA74';
      ctx.fillRect(x - 2, y - 2, 4, 5);
      ctx.fillRect(x - 1, y - 4, 2, 2);
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(x - 1, y - 1, 2, 3);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(x, y, 1, 2);
      break;
    }
    case 'frz': {
      // Crisp 6-point cyan snowflake / ice crystal
      ctx.fillStyle = '#0C4A6E';
      ctx.fillRect(x - 1, y - 4, 3, 9);
      ctx.fillRect(x - 4, y - 1, 9, 3);
      ctx.fillStyle = '#E0F2FE';
      ctx.fillRect(x, y - 4, 1, 9);
      ctx.fillRect(x - 4, y, 9, 1);
      ctx.fillRect(x - 2, y - 2, 1, 1);
      ctx.fillRect(x + 2, y - 2, 1, 1);
      ctx.fillRect(x - 2, y + 2, 1, 1);
      ctx.fillRect(x + 2, y + 2, 1, 1);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(x, y, 1, 1);
      break;
    }
    case 'cnf': {
      // Dizzy spiral / sparkling star
      ctx.fillStyle = '#500724';
      ctx.fillRect(x - 4, y - 3, 8, 6);
      ctx.fillStyle = '#FDE047';
      ctx.fillRect(x - 3, y - 2, 6, 1);
      ctx.fillRect(x + 2, y - 1, 1, 3);
      ctx.fillRect(x - 3, y + 2, 5, 1);
      ctx.fillRect(x - 3, y, 1, 2);
      ctx.fillRect(x - 1, y, 2, 1);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(x, y, 1, 1);
      break;
    }
  }
}

/**
 * Renders ground aura rings and ambient body effects around the player Pokémon when afflicted by status conditions.
 */
export function drawGbaPlayerStatusAura(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  statuses: PlayerStatusVisual[],
  ambientTime: number,
  reducedMotion: boolean
): void {
  if (statuses.length === 0) return;

  const pulse = reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(ambientTime * 6.5);
  const primary = PLAYER_STATUS_THEME[statuses[0].id];

  ctx.save();
  // Primary ground status ring
  ctx.fillStyle = primary.auraFill;
  ctx.beginPath();
  ctx.ellipse(x, y + 13, 22 + pulse * 2, 10 + pulse, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = primary.auraStroke;
  ctx.lineWidth = 1.9;
  ctx.stroke();

  // Secondary inner ring if afflicted by multiple statuses simultaneously
  if (statuses.length > 1) {
    const secondary = PLAYER_STATUS_THEME[statuses[1].id];
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = secondary.auraStroke;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(x, y + 13, 17, 7.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  const hasPsn = statuses.some((s) => s.id === 'psn');
  const hasPar = statuses.some((s) => s.id === 'par');
  const hasSlp = statuses.some((s) => s.id === 'slp');
  const hasFrz = statuses.some((s) => s.id === 'frz');
  const hasCnf = statuses.some((s) => s.id === 'cnf');

  // Freeze translucent crystal shell around the player sprite
  if (hasFrz) {
    drawGbaFreezeOverlay(ctx, x, y, 17);
  }

  // Paralysis electric zig-zag sparks crackling around shoulders
  if (hasPar) {
    const phase = reducedMotion ? 0 : Math.floor(ambientTime * 11) % 3;
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 1.6;
    const sparkOffsets = [
      { sx: -17, sy: -4, dx: 4, dy: -6 },
      { sx: 15, sy: -8, dx: -4, dy: 6 },
      { sx: -12, sy: 6, dx: 5, dy: -4 },
    ];
    for (let i = 0; i < 2; i++) {
      const sp = sparkOffsets[(phase + i) % sparkOffsets.length];
      ctx.beginPath();
      ctx.moveTo(x + sp.sx, y + sp.sy);
      ctx.lineTo(x + sp.sx + sp.dx, y + sp.sy + sp.dy * 0.45);
      ctx.lineTo(x + sp.sx + sp.dx * 0.3, y + sp.sy + sp.dy * 0.7);
      ctx.lineTo(x + sp.sx + sp.dx * 1.15, y + sp.sy + sp.dy);
      ctx.stroke();
    }
  }

  // Poison bubbling violet droplets rising beside head
  if (hasPsn) {
    for (let i = 0; i < 2; i++) {
      const cycle = reducedMotion ? i * 0.5 : (ambientTime * 1.15 + i * 0.52) % 1;
      const bx = x + (i === 0 ? -15 : 15) + Math.sin(cycle * Math.PI * 2) * 2;
      const by = y + 2 - cycle * 22;
      const r = 2.4 + (1 - cycle) * 1.6;
      ctx.globalAlpha = Math.max(0.15, 1 - cycle * 0.85);
      ctx.fillStyle = '#581C87';
      ctx.beginPath();
      ctx.arc(bx, by, r + 0.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#C084FC';
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FAF5FF';
      ctx.fillRect(Math.round(bx - r * 0.35), Math.round(by - r * 0.4), 1.4, 1.4);
    }
    ctx.globalAlpha = 1;
  }

  // Sleep floating animated "Zzz" drifting diagonally above head
  if (hasSlp) {
    ctx.font = '800 9px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const letters = ['Z', 'z', 'z'];
    for (let i = 0; i < letters.length; i++) {
      const t = reducedMotion ? (i + 0.5) / 3 : (ambientTime * 0.68 + i / 3) % 1;
      const zx = x + 11 + t * 14 + Math.sin(t * Math.PI * 2) * 2.5;
      const zy = y - 10 - t * 22;
      ctx.globalAlpha = Math.sin(t * Math.PI) * 0.95;
      ctx.fillStyle = '#1E1B4B';
      ctx.fillText(letters[i], zx + 1, zy + 1);
      ctx.fillStyle = i === 0 ? '#E0E7FF' : '#A5B4FC';
      ctx.fillText(letters[i], zx, zy);
    }
    ctx.globalAlpha = 1;
  }

  // Confusion orbiting dizzy pixel stars halo
  if (hasCnf) {
    const orbitBase = reducedMotion ? 0.4 : ambientTime * 4.4;
    for (let i = 0; i < 3; i++) {
      const a = orbitBase + (i * Math.PI * 2) / 3;
      const sx = Math.round(x + Math.cos(a) * 15);
      const sy = Math.round(y - 21 + Math.sin(a) * 4);
      ctx.fillStyle = '#831843';
      ctx.fillRect(sx - 2, sy - 2, 5, 5);
      ctx.fillStyle = i % 2 === 0 ? '#FDE047' : '#F472B6';
      ctx.fillRect(sx - 1, sy - 1, 3, 3);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(sx, sy, 1, 1);
    }
  }

  ctx.restore();
}

/**
 * Renders crisp overhead pixel-art status indicators (custom icon + color-coded GBA plate + duration bar)
 * directly above the player Pokémon's head for immediate strategic clarity.
 */
export function drawGbaPlayerStatusIndicators(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  statuses: PlayerStatusVisual[],
  ambientTime: number,
  reducedMotion: boolean
): void {
  if (statuses.length === 0) return;

  const badgeW = 39;
  const badgeH = 15;
  const gap = 4;
  const totalW = statuses.length * badgeW + (statuses.length - 1) * gap;
  const bobOffset = reducedMotion ? 0 : Math.round(Math.sin(ambientTime * 5.2) * 1.4);
  let startX = Math.round(x - totalW / 2);
  const topY = Math.round(y - badgeH + bobOffset);

  ctx.save();
  ctx.font = '800 8px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (const st of statuses) {
    const theme = PLAYER_STATUS_THEME[st.id];
    const ratio = Math.max(0, Math.min(1, st.ratio));

    // Crisp drop shadow for contrast over bright grass/snow/lava tiles
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(startX, topY + 2, badgeW + 2, badgeH + 1);

    // Outer pixel border
    ctx.fillStyle = theme.border;
    ctx.fillRect(startX - 1, topY - 1, badgeW + 2, badgeH + 2);

    // Vibrant status body + top specular strip
    ctx.fillStyle = theme.bg;
    ctx.fillRect(startX, topY, badgeW, badgeH);
    ctx.fillStyle = theme.bgHighlight;
    ctx.fillRect(startX, topY, badgeW, 3);

    // Subtle divider between icon cell and label
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.fillRect(startX + 13, topY + 1, 1, badgeH - 4);

    // Hand-crafted pixel icon on left
    drawPixelStatusIcon(ctx, st.id, startX + 7, topY + 6);

    // Bold status code on right
    const labelX = startX + 26;
    const labelY = topY + 6.5;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    ctx.fillText(theme.code, labelX + 0.8, labelY + 0.9);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(theme.code, labelX, labelY);

    // Remaining duration bar along bottom of plate
    ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
    ctx.fillRect(startX + 1, topY + badgeH - 3, badgeW - 2, 2);
    const fillW = Math.max(1, Math.round((badgeW - 2) * ratio));
    ctx.fillStyle = theme.barColor;
    ctx.fillRect(startX + 1, topY + badgeH - 3, fillW, 2);

    startX += badgeW + gap;
  }

  // Tiny downward pointer arrow below center of indicator strip pointing to the player's head
  const primaryBorder = PLAYER_STATUS_THEME[statuses[0].id].border;
  const primaryBg = PLAYER_STATUS_THEME[statuses[0].id].bg;
  const ptrX = Math.round(x);
  const ptrY = topY + badgeH + 1;
  ctx.fillStyle = primaryBorder;
  ctx.fillRect(ptrX - 3, ptrY, 7, 1);
  ctx.fillRect(ptrX - 2, ptrY + 1, 5, 1);
  ctx.fillRect(ptrX - 1, ptrY + 2, 3, 1);
  ctx.fillStyle = primaryBg;
  ctx.fillRect(ptrX - 2, ptrY, 5, 1);
  ctx.fillRect(ptrX - 1, ptrY + 1, 3, 1);

  ctx.restore();
}

/**
 * Subtle Brawl Stars-style close-range melee cleave cone indicator for melee fighters (Scyther / Ceruledge).
 */
export function drawGbaMeleeAimCone(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  range: number,
  halfArc: number,
  color: string,
  active: boolean
): void {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));

  const isFullCircle = halfArc >= Math.PI - 0.05;
  ctx.beginPath();
  if (isFullCircle) {
    ctx.arc(0, 0, range, 0, Math.PI * 2);
  } else {
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, range, angle - halfArc, angle + halfArc);
    ctx.closePath();
  }

  let rgb = '163, 230, 53';
  let hiRgb = '217, 249, 157';
  if (color === '#FCA5A5') {
    rgb = '248, 113, 113';
    hiRgb = '254, 202, 202';
  } else if (color === '#A855F7' || color === '#8B5CF6') {
    rgb = '168, 85, 247';
    hiRgb = '251, 146, 60';
  } else if (color === '#F43F5E') {
    rgb = '244, 63, 94';
    hiRgb = '253, 224, 71';
  } else if (color === '#EAB308' || color === '#FACC15') {
    rgb = '234, 179, 8';
    hiRgb = '254, 240, 138';
  } else if (color === '#D97706' || color === '#F59E0B') {
    rgb = '217, 119, 6';
    hiRgb = '253, 224, 71';
  }

  const grad = ctx.createRadialGradient(0, 0, 10, 0, 0, range);
  grad.addColorStop(0, `rgba(${rgb}, ${active ? 0.05 : 0.02})`);
  grad.addColorStop(0.75, `rgba(${rgb}, ${active ? 0.17 : 0.08})`);
  grad.addColorStop(1, `rgba(${hiRgb}, ${active ? 0.29 : 0.14})`);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = color;
  ctx.globalAlpha = active ? 0.62 : 0.32;
  ctx.lineWidth = active ? 2.2 : 1.5;
  ctx.setLineDash([7, 5]);
  ctx.beginPath();
  if (isFullCircle) {
    ctx.arc(0, 0, range, 0, Math.PI * 2);
  } else {
    ctx.arc(0, 0, range, angle - halfArc, angle + halfArc);
  }
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.restore();
}

export type GbaMeleeStyle =
  | 'scyther'
  | 'ceruledge'
  | 'aegislash_spin'
  | 'sandile_claw'
  | 'fang_bite'
  | 'water_splash'
  | 'headbutt_bash'
  | 'swift_claws'
  | 'heavy_slam'
  | 'shadow_claws'
  | 'night_crescent'
  | 'giant_hammer'
  | 'horn_pierce'
  | 'ice_claws'
  | 'dragon_rend'
  | 'meteor_punch'
  | 'rock_crush'
  | 'glacial_greatsword'
  | 'shogun_slash'
  | 'phantom_flurry'
  | 'dimensional_rift';

/**
 * Crisp Gen-3 GBA close-range cleave VFX anchored directly to melee fighters.
 * Each close-range Pokémon has its own distinct silhouette, motion, and shiny palette.
 */
export function drawGbaMeleeSlash(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  range: number,
  halfArc: number,
  sweepDir: 1 | -1,
  isCross: boolean,
  progress: number,
  isShiny: boolean,
  style: GbaMeleeStyle = 'scyther'
): void {
  const alpha = Math.max(0, Math.min(1, progress < 0.28 ? 1 : (1 - progress) / 0.72));

  if (style === 'fang_bite') {
    // Rattata: Snapping pixel-art jaws clamping shut in front of attacker
    const clamp = progress < 0.42 ? progress / 0.42 : 1;
    const jawGap = (1 - clamp * clamp) * 26 + 2;
    const cx = Math.cos(angle) * (range * 0.56);
    const cy = Math.sin(angle) * (range * 0.56);
    const auraCol = isShiny ? '#FACC15' : '#C084FC';
    const outline = isShiny ? '#713F12' : '#3B0764';

    ctx.save();
    ctx.translate(Math.round(x + cx), Math.round(y + cy));
    ctx.rotate(angle);
    ctx.globalAlpha = alpha;

    // Impact crunch flash when jaws clamp
    if (progress > 0.25) {
      const f = Math.max(0, 1 - (progress - 0.25) / 0.75);
      const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, range * 0.48);
      grad.addColorStop(0, 'rgba(255,255,255,0.85)');
      grad.addColorStop(0.5, isShiny ? 'rgba(250,204,21,0.45)' : 'rgba(192,132,252,0.45)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.globalAlpha = alpha * f;
      ctx.beginPath();
      ctx.arc(0, 0, range * 0.48, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = alpha;
    }

    const drawJaw = (side: -1 | 1) => {
      const yOff = side * jawGap;
      // Jaw curve base
      ctx.fillStyle = outline;
      ctx.beginPath();
      ctx.moveTo(-22, yOff);
      ctx.quadraticCurveTo(2, yOff + side * 14, 24, yOff);
      ctx.lineTo(20, yOff - side * 4);
      ctx.quadraticCurveTo(2, yOff + side * 6, -18, yOff - side * 4);
      ctx.closePath();
      ctx.fill();

      // 4 sharp pixel fangs
      const fangX = [-14, -5, 5, 14];
      const fangLen = [11, 15, 15, 11];
      for (let i = 0; i < fangX.length; i++) {
        const fx = fangX[i];
        const fl = fangLen[i];
        ctx.fillStyle = outline;
        ctx.beginPath();
        ctx.moveTo(fx - 5, yOff);
        ctx.lineTo(fx, yOff - side * (fl + 2));
        ctx.lineTo(fx + 5, yOff);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(fx - 3.2, yOff - side * 1);
        ctx.lineTo(fx, yOff - side * fl);
        ctx.lineTo(fx + 3.2, yOff - side * 1);
        ctx.closePath();
        ctx.fill();
      }
    };
    drawJaw(-1);
    drawJaw(1);

    // Bite crunch spark lines
    if (progress > 0.3) {
      ctx.strokeStyle = auraCol;
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6 + 0.3;
        const r0 = 10 + progress * 8;
        const r1 = 22 + progress * 16;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
        ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
        ctx.stroke();
      }
    }

    ctx.restore();
    return;
  }

  if (style === 'water_splash') {
    // Magikarp: 360° bubbly splash ring with leaping water droplets
    const rOut = range * (0.42 + Math.min(1, progress * 1.45) * 0.62);
    const mainCol = isShiny ? '#FACC15' : '#38BDF8';
    const deepCol = isShiny ? '#B45309' : '#0284C7';

    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.globalAlpha = alpha;

    // Frothy expanding ripple fill
    const grad = ctx.createRadialGradient(0, 0, rOut * 0.35, 0, 0, rOut);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.7, isShiny ? 'rgba(250,204,21,0.28)' : 'rgba(56,189,248,0.3)');
    grad.addColorStop(1, 'rgba(255,255,255,0.58)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rOut, 0, Math.PI * 2);
    ctx.fill();

    // Twin wavy ripple rings
    ctx.strokeStyle = deepCol;
    ctx.lineWidth = 4.2 * (1 - progress * 0.35);
    ctx.beginPath();
    ctx.arc(0, 0, rOut, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, rOut * 0.72, progress * 2.2, progress * 2.2 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 10 splashing droplets leaping outward
    for (let i = 0; i < 10; i++) {
      const a = angle + (Math.PI * 2 * i) / 10 + sweepDir * progress * 0.35;
      const dr = rOut * (0.78 + (i % 2) * 0.28);
      const dx = Math.cos(a) * dr;
      const dy = Math.sin(a) * dr - Math.sin(progress * Math.PI) * 10;
      const dropR = (i % 2 === 0 ? 4.8 : 3.4) * (1 - progress * 0.35);
      ctx.fillStyle = deepCol;
      ctx.beginPath();
      ctx.arc(dx, dy, dropR + 1.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = mainCol;
      ctx.beginPath();
      ctx.arc(dx, dy, dropR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(Math.round(dx - 1.5), Math.round(dy - 1.5), 2, 2);
    }

    ctx.restore();
    return;
  }

  if (style === 'headbutt_bash') {
    // Bidoof: Kinetic shockwave dome + comic white star impact burst
    const p = Math.min(1, progress * 1.35);
    const reach = range * (0.45 + p * 0.58);
    const mainCol = isShiny ? '#FDE047' : '#F59E0B';
    const darkCol = isShiny ? '#854D0E' : '#78350F';

    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(angle);
    ctx.globalAlpha = alpha;

    // 3 nested kinetic compression waves pushing forward
    for (let k = 0; k < 3; k++) {
      const r = reach * (0.52 + k * 0.24);
      ctx.strokeStyle = k === 2 ? darkCol : mainCol;
      ctx.lineWidth = (7 - k * 1.4) * (1 - progress * 0.3);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, r, -halfArc * (0.72 + k * 0.1), halfArc * (0.72 + k * 0.1));
      ctx.stroke();

      ctx.strokeStyle = k === 2 ? '#FFFFFF' : '#FEF3C7';
      ctx.lineWidth = (3.4 - k * 0.6) * (1 - progress * 0.25);
      ctx.beginPath();
      ctx.arc(0, 0, r - 1, -halfArc * (0.68 + k * 0.08), halfArc * (0.68 + k * 0.08));
      ctx.stroke();
    }

    // Comic 8-point bash star right at the impact point
    const sx = reach * 0.86;
    const starR = (16 + p * 8) * (1 - progress * 0.35);
    ctx.save();
    ctx.translate(sx, 0);
    ctx.rotate(progress * 1.6 * sweepDir);
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (Math.PI * i) / 8;
      const r = i % 2 === 0 ? starR : starR * 0.42;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fillStyle = mainCol;
    ctx.strokeStyle = darkCol;
    ctx.lineWidth = 2.4;
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, 0, starR * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
    return;
  }

  if (style === 'swift_claws') {
    // Zigzagoon: 3 parallel lightning-fast diagonal claw scratch marks
    const p = Math.min(1, progress * 1.5);
    const mainCol = isShiny ? '#FB923C' : '#FDE68A';
    const edgeCol = isShiny ? '#9A3412' : '#92400E';

    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(angle);
    ctx.globalAlpha = alpha;

    const offsets = [-16, 0, 16];
    for (let i = 0; i < 3; i++) {
      const delay = i * 0.07;
      const lp = Math.max(0, Math.min(1, (p - delay) / (1 - delay)));
      if (lp <= 0) continue;
      const yOff = offsets[i] * sweepDir;
      const xStart = range * 0.22;
      const xEnd = range * (0.28 + lp * 0.74);
      const tilt = sweepDir * 12;

      // Dark outline streak
      ctx.strokeStyle = edgeCol;
      ctx.lineWidth = 8.5 * (1 - progress * 0.35);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(xStart, yOff - tilt * 0.4);
      ctx.quadraticCurveTo((xStart + xEnd) * 0.5, yOff + tilt * 0.2, xEnd, yOff + tilt * 0.45);
      ctx.stroke();

      // Golden scratch body
      ctx.strokeStyle = mainCol;
      ctx.lineWidth = 5.2 * (1 - progress * 0.3);
      ctx.beginPath();
      ctx.moveTo(xStart + 2, yOff - tilt * 0.4);
      ctx.quadraticCurveTo((xStart + xEnd) * 0.5, yOff + tilt * 0.2, xEnd - 1, yOff + tilt * 0.45);
      ctx.stroke();

      // Razor white core
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(xStart + 6, yOff - tilt * 0.35);
      ctx.lineTo(xEnd - 2, yOff + tilt * 0.42);
      ctx.stroke();
    }

    ctx.restore();
    return;
  }

  if (style === 'heavy_slam') {
    // Snorlax: Massive seismic fist slam with ground cracks & dust clouds
    const p = Math.min(1, progress * 1.3);
    const slamX = Math.cos(angle) * (range * 0.48);
    const slamY = Math.sin(angle) * (range * 0.48);
    const rShock = range * (0.38 + p * 0.42);
    const dustCol = isShiny ? '#60A5FA' : '#CBD5E1';
    const rockCol = isShiny ? '#1E3A8A' : '#475569';

    ctx.save();
    ctx.translate(Math.round(x + slamX), Math.round(y + slamY));
    ctx.globalAlpha = alpha;

    // Seismic crater fill
    const grad = ctx.createRadialGradient(0, 0, 6, 0, 0, rShock);
    grad.addColorStop(0, 'rgba(255,255,255,0.65)');
    grad.addColorStop(0.5, isShiny ? 'rgba(96,165,250,0.34)' : 'rgba(148,163,184,0.36)');
    grad.addColorStop(1, 'rgba(15,23,42,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rShock, 0, Math.PI * 2);
    ctx.fill();

    // Jagged radial ground cracks
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 3;
    for (let i = 0; i < 7; i++) {
      const a = angle + (Math.PI * 2 * i) / 7;
      const midR = rShock * 0.52;
      const tipR = rShock * 0.96;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 8, Math.sin(a) * 8);
      ctx.lineTo(Math.cos(a + 0.14) * midR, Math.sin(a + 0.14) * midR);
      ctx.lineTo(Math.cos(a - 0.08) * tipR, Math.sin(a - 0.08) * tipR);
      ctx.stroke();
    }

    // Thick seismic shockwave ring
    ctx.strokeStyle = rockCol;
    ctx.lineWidth = 7 * (1 - progress * 0.4);
    ctx.beginPath();
    ctx.arc(0, 0, rShock, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, rShock - 2, 0, Math.PI * 2);
    ctx.stroke();

    // Billowing dust clouds around rim
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8 + progress * 0.4;
      const px = Math.cos(a) * rShock * 0.85;
      const py = Math.sin(a) * rShock * 0.85;
      const puffR = (8 + (i % 2) * 4) * (1 - progress * 0.45);
      ctx.fillStyle = dustCol;
      ctx.beginPath();
      ctx.arc(px, py, puffR, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    return;
  }

  if (style === 'shadow_claws') {
    // Mimikyu: Eerie dark spectral claw hand raking 4 jagged purple shadow tears
    const p = Math.min(1, progress * 1.45);
    const darkVoid = isShiny ? '#18181B' : '#1E1B4B';
    const glowCol = isShiny ? '#E4E4E7' : '#C084FC';
    const coreCol = isShiny ? '#F43F5E' : '#F0ABFC';

    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(angle);
    ctx.globalAlpha = alpha;

    // Eerie dark mist cone
    const mist = ctx.createRadialGradient(0, 0, 10, 0, 0, range);
    mist.addColorStop(0, 'rgba(15, 10, 35, 0.5)');
    mist.addColorStop(0.65, isShiny ? 'rgba(63, 63, 70, 0.35)' : 'rgba(88, 28, 135, 0.38)');
    mist.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = mist;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, range, -halfArc, halfArc);
    ctx.closePath();
    ctx.fill();

    // 4 curved jagged shadowy claw rakes
    const lanes = [-0.66, -0.22, 0.22, 0.66];
    for (let i = 0; i < lanes.length; i++) {
      const a0 = lanes[i] * halfArc - sweepDir * 0.32 * (1 - p);
      const a1 = lanes[i] * halfArc + sweepDir * 0.35 * p;
      const r = range * (i === 1 || i === 2 ? 0.96 : 0.82);

      // Pitch-black shadow claw stroke
      ctx.strokeStyle = darkVoid;
      ctx.lineWidth = 10 * (1 - progress * 0.25);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(Math.cos(a0) * 18, Math.sin(a0) * 18);
      ctx.quadraticCurveTo(
        Math.cos((a0 + a1) * 0.5) * (r * 0.68),
        Math.sin((a0 + a1) * 0.5) * (r * 0.68) + sweepDir * 8,
        Math.cos(a1) * r,
        Math.sin(a1) * r
      );
      ctx.stroke();

      // Glowing eerie phantom edge
      ctx.strokeStyle = glowCol;
      ctx.lineWidth = 4.2 * (1 - progress * 0.25);
      ctx.stroke();

      // Spectral claw tip spark
      const tx = Math.cos(a1) * r;
      const ty = Math.sin(a1) * r;
      ctx.fillStyle = coreCol;
      ctx.beginPath();
      ctx.arc(tx, ty, 4.5 * (1 - progress * 0.35), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    return;
  }

  if (style === 'night_crescent') {
    // Absol: Surging obsidian & crimson crescent moon blade + glowing crimson mark
    const p = Math.min(1, progress * 1.4);
    const waveR = range * (0.45 + p * 0.58);
    const bladeDark = '#0F172A';
    const bladeAccent = isShiny ? '#FB7185' : '#F43F5E';
    const bladeHi = isShiny ? '#FEF08A' : '#FDA4AF';

    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(angle);
    ctx.globalAlpha = alpha;

    // Crescent moon wave body
    ctx.beginPath();
    ctx.arc(0, 0, waveR, -halfArc * 0.88, halfArc * 0.88, false);
    ctx.arc(-waveR * 0.22, 0, waveR * 0.84, halfArc * 0.72, -halfArc * 0.72, true);
    ctx.closePath();
    ctx.fillStyle = bladeDark;
    ctx.fill();
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = bladeAccent;
    ctx.stroke();

    // Inner glowing crimson edge
    ctx.strokeStyle = bladeHi;
    ctx.lineWidth = 3.4 * (1 - progress * 0.3);
    ctx.beginPath();
    ctx.arc(0, 0, waveR - 2, -halfArc * 0.8, halfArc * 0.8);
    ctx.stroke();

    // Iconic Absol cross-flare at apex
    const fx = waveR - 2;
    const fSize = 15 * (1 - progress * 0.35);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(fx - fSize, 0);
    ctx.lineTo(fx + fSize, 0);
    ctx.moveTo(fx, -fSize);
    ctx.lineTo(fx, fSize);
    ctx.stroke();

    ctx.restore();
    return;
  }

  if (style === 'giant_hammer') {
    // Tinkaton: Giant metallic war-hammer swinging across the arc + starry slam shockwave
    const p = Math.min(1, progress * 1.45);
    const swingA = -halfArc * 0.9 * sweepDir + halfArc * 1.8 * sweepDir * p;
    const metalMain = isShiny ? '#B45309' : '#94A3B8';
    const metalHi = isShiny ? '#FDE68A' : '#E2E8F0';
    const pinkGlow = isShiny ? '#F59E0B' : '#F472B6';

    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(angle);
    ctx.globalAlpha = alpha;

    // Sweeping pink-steel motion trail behind the hammer head
    const trailStart = Math.min(-halfArc * 0.9 * sweepDir, swingA);
    const trailEnd = Math.max(-halfArc * 0.9 * sweepDir, swingA);
    ctx.strokeStyle = pinkGlow;
    ctx.globalAlpha = alpha * 0.45;
    ctx.lineWidth = 26 * (1 - progress * 0.3);
    ctx.beginPath();
    ctx.arc(0, 0, range * 0.78, trailStart, trailEnd);
    ctx.stroke();
    ctx.globalAlpha = alpha;

    // Rotating giant pixel hammer
    ctx.save();
    ctx.rotate(swingA);
    // Steel handle
    ctx.fillStyle = '#334155';
    ctx.fillRect(10, -4, range * 0.66, 8);
    ctx.fillStyle = metalHi;
    ctx.fillRect(12, -2, range * 0.62, 3);

    // Massive boxy war-hammer head
    const hx = range * 0.66;
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(hx - 4, -22, 30, 44);
    ctx.fillStyle = metalMain;
    ctx.fillRect(hx - 1, -19, 24, 38);
    ctx.fillStyle = metalHi;
    ctx.fillRect(hx + 2, -16, 18, 12);
    // Fairy-pink accent stripe
    ctx.fillStyle = pinkGlow;
    ctx.fillRect(hx + 8, -19, 6, 38);
    ctx.restore();

    // Star-burst slam ring at impact end
    if (p > 0.55) {
      const impT = (p - 0.55) / 0.45;
      const ix = Math.cos(swingA) * (range * 0.8);
      const iy = Math.sin(swingA) * (range * 0.8);
      ctx.strokeStyle = pinkGlow;
      ctx.lineWidth = 4 * (1 - impT * 0.5);
      ctx.beginPath();
      ctx.arc(ix, iy, 12 + impT * 32, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ix, iy, 8 * (1 - impT * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    return;
  }

  if (style === 'horn_pierce') {
    // Heracross: High-velocity beetle-horn lance piercing forward in a spiral wind tunnel
    const p = Math.min(1, progress * 1.45);
    const tipX = range * (0.45 + p * 0.6);
    const hornCol = isShiny ? '#EC4899' : '#6366F1';
    const hiCol = isShiny ? '#FBCFE8' : '#C7D2FE';

    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(angle);
    ctx.globalAlpha = alpha;

    // Piercing spear cone beam
    const grad = ctx.createLinearGradient(12, 0, tipX, 0);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.6, isShiny ? 'rgba(236,72,153,0.65)' : 'rgba(99,102,241,0.7)');
    grad.addColorStop(1, '#FFFFFF');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(12, -14 * (1 - progress * 0.3));
    ctx.lineTo(tipX + 8, 0);
    ctx.lineTo(12, 14 * (1 - progress * 0.3));
    ctx.closePath();
    ctx.fill();

    // Central white-hot lance needle
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 4.2 * (1 - progress * 0.35);
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(tipX + 6, 0);
    ctx.stroke();

    // 3 concentric armor-piercing wind-tunnel rings along the thrust axis
    for (let k = 0; k < 3; k++) {
      const rx = 24 + k * (tipX - 28) * 0.38;
      const ry = (18 - k * 3.5) * (0.7 + p * 0.4);
      ctx.strokeStyle = k === 2 ? '#FFFFFF' : hiCol;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(rx, 0, 5.5, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Twin spiralling air ribbons
    ctx.strokeStyle = hornCol;
    ctx.lineWidth = 2.4;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      for (let t = 0; t <= 10; t++) {
        const frac = t / 10;
        const px = 14 + frac * (tipX - 14);
        const py = Math.sin(frac * Math.PI * 2.5 - progress * 8) * (13 * (1 - frac * 0.65)) * s;
        if (t === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    ctx.restore();
    return;
  }

  if (style === 'ice_claws') {
    // Weavile: Rapid triple crystalline frost claw rends + hexagonal frost shards
    const p = Math.min(1, progress * 1.45);
    const iceMain = isShiny ? '#F472B6' : '#38BDF8';
    const iceDark = isShiny ? '#831843' : '#0369A1';
    const iceHi = isShiny ? '#FCE7F3' : '#E0F2FE';

    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(angle);
    ctx.globalAlpha = alpha;

    // Frosty icy cone flash
    const cone = ctx.createRadialGradient(0, 0, 10, 0, 0, range);
    cone.addColorStop(0, 'rgba(224,242,254,0.06)');
    cone.addColorStop(0.7, isShiny ? 'rgba(244,114,182,0.28)' : 'rgba(56,189,248,0.32)');
    cone.addColorStop(1, 'rgba(255,255,255,0.45)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, range * (0.7 + p * 0.3), -halfArc, halfArc);
    ctx.closePath();
    ctx.fill();

    // Triple criss-crossing razor ice-claw slashes
    const cx = range * 0.56;
    const cuts = [
      { x0: cx - 24, y0: -28, x1: cx + 26, y1: 24 },
      { x0: cx - 24, y0: 28, x1: cx + 26, y1: -24 },
      { x0: cx - 30, y0: 0, x1: cx + 32, y1: 0 },
    ];
    for (let i = 0; i < cuts.length; i++) {
      const c = cuts[i];
      const cp = Math.max(0, Math.min(1, (p - i * 0.08) * 1.4));
      if (cp <= 0) continue;
      const ex = c.x0 + (c.x1 - c.x0) * cp;
      const ey = c.y0 + (c.y1 - c.y0) * cp;

      ctx.strokeStyle = iceDark;
      ctx.lineWidth = 8 * (1 - progress * 0.3);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(c.x0, c.y0);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      ctx.strokeStyle = iceMain;
      ctx.lineWidth = 4.6 * (1 - progress * 0.3);
      ctx.stroke();

      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // 6 sparkling diamond ice shards bursting outward
    for (let i = 0; i < 6; i++) {
      const a = -halfArc * 0.8 + (halfArc * 1.6 * i) / 5;
      const r = range * (0.55 + p * 0.45);
      const sx = Math.cos(a) * r;
      const sy = Math.sin(a) * r;
      const s = 6 * (1 - progress * 0.35);
      ctx.fillStyle = iceHi;
      ctx.strokeStyle = iceDark;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(sx, sy - s);
      ctx.lineTo(sx + s * 0.65, sy);
      ctx.lineTo(sx, sy + s);
      ctx.lineTo(sx - s * 0.65, sy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
    return;
  }

  if (style === 'dragon_rend') {
    // Garchomp: Savage dual draconic cobalt + crimson claw waves with jagged energy & bleed sparks
    const p = Math.min(1, progress * 1.4);
    const rOut = range * (0.72 + p * 0.3);
    const drakeMain = isShiny ? '#475569' : '#4F46E5';
    const drakeCrimson = isShiny ? '#F97316' : '#EF4444';

    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(angle);
    ctx.globalAlpha = alpha;

    // 3 savage jagged draconic claw arcs sweeping wide
    const radii = [rOut, rOut * 0.82, rOut * 0.64];
    for (let k = 0; k < 3; k++) {
      const span = halfArc * (0.95 - k * 0.08);
      const head = -span * sweepDir + span * 2 * sweepDir * p;
      const tail = -span * sweepDir + span * 2 * sweepDir * Math.max(0, p - 0.52);
      const a0 = Math.min(tail, head);
      const a1 = Math.max(tail, head);

      ctx.strokeStyle = '#1E1B4B';
      ctx.lineWidth = (12 - k * 2) * (1 - progress * 0.25);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, radii[k], a0, a1);
      ctx.stroke();

      ctx.strokeStyle = k === 1 ? drakeCrimson : drakeMain;
      ctx.lineWidth = (7.5 - k * 1.4) * (1 - progress * 0.25);
      ctx.beginPath();
      ctx.arc(0, 0, radii[k], a0, a1);
      ctx.stroke();

      ctx.strokeStyle = k === 1 ? '#FEF08A' : '#C7D2FE';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, radii[k] + 1, a0, a1);
      ctx.stroke();
    }

    // Crimson dragon-bleed spark droplets flying off leading arc
    const leadA = -halfArc * 0.9 * sweepDir + halfArc * 1.8 * sweepDir * p;
    for (let i = 0; i < 5; i++) {
      const a = leadA - sweepDir * i * 0.14;
      const r = rOut * (0.68 + (i % 3) * 0.14);
      ctx.fillStyle = i % 2 === 0 ? drakeCrimson : '#FEF08A';
      ctx.fillRect(Math.round(Math.cos(a) * r) - 2, Math.round(Math.sin(a) * r) - 2, 5, 5);
    }

    ctx.restore();
    return;
  }

  if (style === 'meteor_punch') {
    // Metagross: Rocket-boosted metallic comet fist plunging forward with cyan star-burst
    const p = Math.min(1, progress * 1.4);
    const fx = range * (0.36 + p * 0.62);
    const steelMain = isShiny ? '#FACC15' : '#38BDF8';
    const steelDark = isShiny ? '#713F12' : '#0F172A';
    const coreGlow = isShiny ? '#FEF9C3' : '#E0F2FE';

    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(angle);
    ctx.globalAlpha = alpha;

    // Blazing comet jet trail behind the fist
    const tailGrad = ctx.createLinearGradient(8, 0, fx, 0);
    tailGrad.addColorStop(0, 'rgba(56,189,248,0)');
    tailGrad.addColorStop(0.55, isShiny ? 'rgba(250,204,21,0.5)' : 'rgba(56,189,248,0.55)');
    tailGrad.addColorStop(1, 'rgba(255,255,255,0.92)');
    ctx.fillStyle = tailGrad;
    ctx.beginPath();
    ctx.moveTo(8, -22 * (1 - progress * 0.35));
    ctx.lineTo(fx, -10);
    ctx.lineTo(fx + 14, 0);
    ctx.lineTo(fx, 10);
    ctx.lineTo(8, 22 * (1 - progress * 0.35));
    ctx.closePath();
    ctx.fill();

    // Heavy armored metallic fist hexagon at leading point
    ctx.fillStyle = steelDark;
    ctx.beginPath();
    ctx.arc(fx, 0, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = steelMain;
    ctx.beginPath();
    ctx.arc(fx, 0, 13.5, 0, Math.PI * 2);
    ctx.fill();
    // Iconic X metallic cross on Metagross fist
    ctx.strokeStyle = coreGlow;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(fx - 7, -7);
    ctx.lineTo(fx + 7, 7);
    ctx.moveTo(fx + 7, -7);
    ctx.lineTo(fx - 7, 7);
    ctx.stroke();

    // Expanding steel impact shock-ring
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3.2 * (1 - progress * 0.4);
    ctx.beginPath();
    ctx.ellipse(fx + 4, 0, 8 + p * 12, 22 + p * 26, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
    return;
  }

  if (style === 'rock_crush') {
    // Tyranitar: Earth-shattering granite spikes erupting across the frontal cone + rubble chunks
    const p = Math.min(1, progress * 1.4);
    const rockDark = '#292524';
    const rockMid = isShiny ? '#A16207' : '#78716C';
    const rockHi = isShiny ? '#FDE047' : '#D6D3D1';
    const energyCol = isShiny ? '#FACC15' : '#84CC16';

    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(angle);
    ctx.globalAlpha = alpha;

    // Seismic earth shockwave cone
    const coneGrad = ctx.createRadialGradient(0, 0, 10, 0, 0, range);
    coneGrad.addColorStop(0, 'rgba(120,113,108,0.12)');
    coneGrad.addColorStop(0.65, isShiny ? 'rgba(234,179,8,0.34)' : 'rgba(132,204,22,0.28)');
    coneGrad.addColorStop(1, 'rgba(41,37,36,0.42)');
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, range * (0.65 + p * 0.35), -halfArc * 0.92, halfArc * 0.92);
    ctx.closePath();
    ctx.fill();

    // 5 jagged granite rock spikes jutting out radially
    const spikeAngles = [-0.72, -0.36, 0, 0.36, 0.72];
    for (let i = 0; i < spikeAngles.length; i++) {
      const sa = spikeAngles[i] * halfArc;
      const sLen = range * (i === 2 ? 1.02 : i === 1 || i === 3 ? 0.9 : 0.78) * (0.45 + p * 0.55);
      const baseW = i === 2 ? 12 : 9;
      ctx.save();
      ctx.rotate(sa);

      ctx.fillStyle = rockDark;
      ctx.beginPath();
      ctx.moveTo(18, -baseW);
      ctx.lineTo(sLen + 4, 0);
      ctx.lineTo(18, baseW);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = rockMid;
      ctx.beginPath();
      ctx.moveTo(20, -baseW + 2.5);
      ctx.lineTo(sLen, 0);
      ctx.lineTo(20, baseW - 2.5);
      ctx.closePath();
      ctx.fill();

      // Sunlit faceted upper rock face
      ctx.fillStyle = rockHi;
      ctx.beginPath();
      ctx.moveTo(22, -baseW + 3);
      ctx.lineTo(sLen - 2, 0);
      ctx.lineTo(22, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Green/gold seismic crack arc & flying rubble pixels
    ctx.strokeStyle = energyCol;
    ctx.lineWidth = 3.2 * (1 - progress * 0.35);
    ctx.beginPath();
    ctx.arc(0, 0, range * (0.58 + p * 0.36), -halfArc * 0.85, halfArc * 0.85);
    ctx.stroke();

    for (let i = 0; i < 6; i++) {
      const a = -halfArc * 0.75 + (halfArc * 1.5 * i) / 5;
      const dist = range * (0.4 + p * 0.65);
      ctx.fillStyle = i % 2 === 0 ? rockHi : rockDark;
      ctx.fillRect(Math.round(Math.cos(a) * dist) - 3, Math.round(Math.sin(a) * dist) - 3, 6, 6);
    }

    ctx.restore();
    return;
  }

  if (style === 'glacial_greatsword') {
    // Baxcalibur: Colossal faceted glacier greatsword cleaving wide with ice spikes
    const p = Math.min(1, progress * 1.4);
    const sweepA = -halfArc * 0.92 * sweepDir + halfArc * 1.84 * sweepDir * p;
    const iceDeep = isShiny ? '#1D4ED8' : '#0284C7';
    const iceMid = isShiny ? '#60A5FA' : '#38BDF8';
    const iceBright = '#E0F2FE';

    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(angle);
    ctx.globalAlpha = alpha;

    // Frozen crystal wake arc
    const a0 = Math.min(-halfArc * 0.92 * sweepDir, sweepA);
    const a1 = Math.max(-halfArc * 0.92 * sweepDir, sweepA);
    const rWake = range * 0.92;
    const wakeGrad = ctx.createRadialGradient(0, 0, 16, 0, 0, rWake);
    wakeGrad.addColorStop(0, 'rgba(56,189,248,0.05)');
    wakeGrad.addColorStop(0.6, 'rgba(56,189,248,0.34)');
    wakeGrad.addColorStop(1, 'rgba(224,242,254,0.75)');
    ctx.fillStyle = wakeGrad;
    ctx.beginPath();
    ctx.arc(0, 0, rWake, a0, a1, false);
    ctx.arc(0, 0, 18, a1, a0, true);
    ctx.closePath();
    ctx.fill();

    // Jagged frozen crystal edge along outer rim
    ctx.strokeStyle = iceDeep;
    ctx.lineWidth = 10 * (1 - progress * 0.25);
    ctx.beginPath();
    ctx.arc(0, 0, rWake - 3, a0, a1);
    ctx.stroke();

    ctx.strokeStyle = iceBright;
    ctx.lineWidth = 4 * (1 - progress * 0.25);
    ctx.beginPath();
    ctx.arc(0, 0, rWake - 2, a0, a1);
    ctx.stroke();

    // Physical dorsal glacier greatsword blade sweeping at the leading edge
    ctx.save();
    ctx.rotate(sweepA);
    ctx.fillStyle = '#0C4A6E';
    ctx.beginPath();
    ctx.moveTo(14, -9);
    ctx.lineTo(range * 0.8, -12);
    ctx.lineTo(range + 4, 0);
    ctx.lineTo(range * 0.8, 12);
    ctx.lineTo(14, 9);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = iceMid;
    ctx.beginPath();
    ctx.moveTo(18, -6);
    ctx.lineTo(range * 0.78, -9);
    ctx.lineTo(range, 0);
    ctx.lineTo(range * 0.78, 9);
    ctx.lineTo(18, 6);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(22, -2);
    ctx.lineTo(range * 0.94, 0);
    ctx.lineTo(22, 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.restore();
    return;
  }

  if (style === 'shogun_slash') {
    // Kingambit: Imperial samurai black-and-crimson katana iaijutsu draw-slash with gold glints
    const p = Math.min(1, progress * 1.5);
    const aStart = -halfArc * sweepDir;
    const aHead = aStart + halfArc * 2 * sweepDir * p;
    const aTail = aStart + halfArc * 2 * sweepDir * Math.max(0, p - 0.55);
    const a0 = Math.min(aTail, aHead);
    const a1 = Math.max(aTail, aHead);
    const rOut = range * (0.88 + p * 0.14);
    const crimson = isShiny ? '#3B82F6' : '#DC2626';
    const gold = '#FACC15';

    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(angle);
    ctx.globalAlpha = alpha;

    // Dramatic ink-black calligraphy brush arc
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 22 * (1 - progress * 0.35);
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.arc(0, 0, rOut - 8, a0, a1);
    ctx.stroke();

    // Imperial crimson inner edge
    ctx.strokeStyle = crimson;
    ctx.lineWidth = 11 * (1 - progress * 0.3);
    ctx.beginPath();
    ctx.arc(0, 0, rOut - 5, a0, a1);
    ctx.stroke();

    // Blinding razor-thin white katana flash line
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, rOut - 1, a0, a1);
    ctx.stroke();

    // Golden imperial crest cross-glint at blade tip
    const gx = Math.cos(aHead) * (rOut - 2);
    const gy = Math.sin(aHead) * (rOut - 2);
    const gl = 14 * (1 - progress * 0.3);
    ctx.strokeStyle = gold;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(gx - gl, gy);
    ctx.lineTo(gx + gl, gy);
    ctx.moveTo(gx, gy - gl);
    ctx.lineTo(gx, gy + gl);
    ctx.stroke();

    ctx.restore();
    return;
  }

  if (style === 'phantom_flurry') {
    // Annihilape: Twin spectral boxing punches bursting out of violet rage mist
    const p = Math.min(1, progress * 1.45);
    const rageCol = isShiny ? '#38BDF8' : '#A855F7';
    const rageDark = isShiny ? '#0C4A6E' : '#3B0764';
    const hiCol = isShiny ? '#E0F2FE' : '#F3E8FF';

    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(angle);
    ctx.globalAlpha = alpha;

    const punches = [
      { ang: -0.34 * sweepDir, delay: 0, distMult: 0.88 },
      { ang: 0.3 * sweepDir, delay: 0.14, distMult: 0.98 },
      { ang: 0, delay: 0.24, distMult: 0.74 },
    ];
    for (const pu of punches) {
      const lp = Math.max(0, Math.min(1, (p - pu.delay) / (1 - pu.delay)));
      if (lp <= 0) continue;
      const r = range * (0.32 + lp * 0.66) * pu.distMult;
      const px = Math.cos(pu.ang) * r;
      const py = Math.sin(pu.ang) * r;

      // Spectral fist motion streak
      ctx.strokeStyle = rageCol;
      ctx.globalAlpha = alpha * 0.55;
      ctx.lineWidth = 14 * (1 - lp * 0.45);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(Math.cos(pu.ang) * 14, Math.sin(pu.ang) * 14);
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.globalAlpha = alpha;

      // Concentric phantom shock-ring at impact
      ctx.strokeStyle = hiCol;
      ctx.lineWidth = 2.6 * (1 - lp * 0.4);
      ctx.beginPath();
      ctx.arc(px, py, 9 + lp * 16, 0, Math.PI * 2);
      ctx.stroke();

      // Ghostly boxing fist silhouette
      ctx.fillStyle = rageDark;
      ctx.beginPath();
      ctx.arc(px, py, 12.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = rageCol;
      ctx.beginPath();
      ctx.arc(px, py, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(px + 2, py - 2, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    return;
  }

  if (style === 'dimensional_rift') {
    // Giratina: Reality-shattering black-void tear rimmed in crimson & gold with distortion lightning
    const p = Math.min(1, progress * 1.4);
    const rOut = range * (0.8 + p * 0.22);
    const crimson = isShiny ? '#22D3EE' : '#DC2626';
    const gold = isShiny ? '#E2E8F0' : '#FACC15';

    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(angle);
    ctx.globalAlpha = alpha;

    const span = halfArc * (0.72 + p * 0.28);
    const steps = 10;

    // Jagged void crack polyline arcing across the distortion rift
    const pts: Array<{ x: number; y: number }> = [];
    for (let i = 0; i <= steps; i++) {
      const frac = i / steps;
      const a = -span + frac * span * 2;
      const jitter = i === 0 || i === steps ? 0 : (i % 2 === 0 ? 1 : -1) * 9 * sweepDir;
      const r = rOut - 8 + jitter;
      pts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
    }

    // Outer crimson antimatter glow
    ctx.strokeStyle = crimson;
    ctx.lineWidth = 22 * (1 - progress * 0.25);
    ctx.lineJoin = 'miter';
    ctx.lineCap = 'round';
    ctx.beginPath();
    pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
    ctx.stroke();

    // Pitch-black void tear core
    ctx.strokeStyle = '#050509';
    ctx.lineWidth = 12 * (1 - progress * 0.25);
    ctx.stroke();

    // Golden distortion lightning vein inside the black void
    ctx.strokeStyle = gold;
    ctx.lineWidth = 3.2;
    ctx.stroke();

    // Floating geometric distortion shards scattering off the rift
    for (let i = 1; i < steps; i += 2) {
      const pt = pts[i];
      const shardPush = 1 + p * 0.22;
      const sx = pt.x * shardPush;
      const sy = pt.y * shardPush;
      ctx.fillStyle = i % 4 === 1 ? gold : crimson;
      ctx.strokeStyle = '#050509';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 6);
      ctx.lineTo(sx + 5, sy);
      ctx.lineTo(sx, sy + 6);
      ctx.lineTo(sx - 5, sy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
    return;
  }

  if (style === 'aegislash_spin') {
    // Full 360-degree Royal Sword Spin around Aegislash
    const spinRot = angle + sweepDir * progress * Math.PI * 2.35;
    const rOut = range * (0.86 + Math.min(1, progress * 2.5) * 0.14);
    const bladeCol = isShiny ? '#EF4444' : '#EAB308';
    const edgeCol = isShiny ? '#FEF08A' : '#E2E8F0';
    const auraRgb = isShiny ? '239, 68, 68' : '234, 179, 8';

    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.globalAlpha = alpha;

    // Radiant steel-gold circular cleave ring
    const ringGrad = ctx.createRadialGradient(0, 0, 14, 0, 0, rOut);
    ringGrad.addColorStop(0, `rgba(${auraRgb}, 0.04)`);
    ringGrad.addColorStop(0.62, `rgba(${auraRgb}, 0.24)`);
    ringGrad.addColorStop(0.92, `rgba(255, 255, 255, 0.56)`);
    ringGrad.addColorStop(1, `rgba(${auraRgb}, 0)`);
    ctx.fillStyle = ringGrad;
    ctx.beginPath();
    ctx.arc(0, 0, rOut, 0, Math.PI * 2);
    ctx.fill();

    // Two opposing sweeping royal sword arcs spinning 360 degrees
    for (let k = 0; k < 2; k++) {
      const a0 = spinRot + k * Math.PI;
      const a1 = a0 + sweepDir * Math.PI * 0.82;
      const startA = sweepDir > 0 ? a0 : a1;
      const endA = sweepDir > 0 ? a1 : a0;

      ctx.strokeStyle = isShiny ? '#450A0A' : '#1E1B4B';
      ctx.lineWidth = 14 * (1 - progress * 0.25);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, rOut - 7, startA, endA);
      ctx.stroke();

      ctx.strokeStyle = bladeCol;
      ctx.lineWidth = 9 * (1 - progress * 0.25);
      ctx.beginPath();
      ctx.arc(0, 0, rOut - 7, startA, endA);
      ctx.stroke();

      ctx.strokeStyle = edgeCol;
      ctx.lineWidth = 4 * (1 - progress * 0.2);
      ctx.beginPath();
      ctx.arc(0, 0, rOut - 4, startA, endA);
      ctx.stroke();

      // Glowing sword blade spoke pointing to leading tip
      const leadA = sweepDir > 0 ? endA : startA;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(leadA) * 14, Math.sin(leadA) * 14);
      ctx.lineTo(Math.cos(leadA) * (rOut - 1), Math.sin(leadA) * (rOut - 1));
      ctx.stroke();
    }

    ctx.restore();
    return;
  }

  if (style === 'sandile_claw') {
    // Brawl Stars Rosa-style punchy sandy claw cone flurry
    const p = Math.min(1, progress * 1.4);
    const reach = range * (0.48 + p * 0.56);
    const sandRgb = isShiny ? '250, 204, 21' : '217, 119, 6';
    const hiCol = isShiny ? '#FEF9C3' : '#FDE047';
    const midCol = isShiny ? '#EAB308' : '#D97706';

    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(angle);
    ctx.globalAlpha = alpha;

    // Sandy shockwave cone swath
    const grad = ctx.createRadialGradient(0, 0, 12, 0, 0, reach);
    grad.addColorStop(0, `rgba(${sandRgb}, 0.08)`);
    grad.addColorStop(0.6, `rgba(${sandRgb}, 0.34)`);
    grad.addColorStop(1, `rgba(254, 240, 138, 0.52)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, reach, -halfArc, halfArc);
    ctx.closePath();
    ctx.fill();

    // 3 punching sand-claw shock streaks bursting forward in the cone
    const clawAngles = [-halfArc * 0.58, 0, halfArc * 0.58];
    for (let i = 0; i < clawAngles.length; i++) {
      const ca = clawAngles[i] + (sweepDir * 0.08 * (1 - p));
      const r0 = Math.max(14, reach * 0.34);
      const r1 = reach * (i === 1 ? 1.02 : 0.92);
      ctx.save();
      ctx.rotate(ca);

      // Dark desert outline
      ctx.fillStyle = '#451A03';
      ctx.beginPath();
      ctx.moveTo(r0, -5);
      ctx.lineTo(r1 + 4, 0);
      ctx.lineTo(r0, 5);
      ctx.closePath();
      ctx.fill();

      // Golden sand claw jab
      ctx.fillStyle = midCol;
      ctx.beginPath();
      ctx.moveTo(r0 + 2, -3.5);
      ctx.lineTo(r1 + 1, 0);
      ctx.lineTo(r0 + 2, 3.5);
      ctx.closePath();
      ctx.fill();

      // White-hot punch tip
      ctx.fillStyle = hiCol;
      ctx.beginPath();
      ctx.arc(r1 - 4, 0, 5.5 * (1 - progress * 0.4), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Leading sand shock arc
    ctx.strokeStyle = hiCol;
    ctx.lineWidth = 3.2 * (1 - progress * 0.4);
    ctx.beginPath();
    ctx.arc(0, 0, reach - 2, -halfArc * 0.9, halfArc * 0.9);
    ctx.stroke();

    ctx.restore();
    return;
  }

  const isCeruledge = style === 'ceruledge';
  const outlineCol = isCeruledge
    ? isShiny
      ? '#4C0519'
      : '#1E1B4B'
    : isShiny
      ? '#7F1D1D'
      : '#14532D';
  const midCol = isCeruledge
    ? isShiny
      ? '#E11D48'
      : '#7C3AED'
    : isShiny
      ? '#EF4444'
      : '#84CC16';
  const brightCol = isCeruledge
    ? isShiny
      ? '#FDE047'
      : '#FB923C'
    : isShiny
      ? '#FCA5A5'
      : '#D9F99D';
  const swathRgb = isCeruledge
    ? isShiny
      ? '244, 63, 94'
      : '139, 92, 246'
    : isShiny
      ? '239, 68, 68'
      : '163, 230, 53';
  const steelRgb = isCeruledge
    ? isShiny
      ? '254, 240, 138'
      : '251, 146, 60'
    : isShiny
      ? '254, 226, 226'
      : '236, 252, 203';

  const drawScytheSweep = (dir: 1 | -1, scaleR: number, thickMult: number, phaseOffset: number) => {
    const p = Math.max(0, Math.min(1, progress * 1.35 - phaseOffset));
    if (p <= 0) return;

    const headFrac = Math.min(1, p * 1.6);
    const tailFrac = Math.max(0, (p - 0.22) * 1.28);
    if (headFrac <= tailFrac + 0.03) return;

    const startA =
      dir > 0
        ? angle - halfArc + halfArc * 2 * tailFrac
        : angle + halfArc - halfArc * 2 * headFrac;
    const endA =
      dir > 0
        ? angle - halfArc + halfArc * 2 * headFrac
        : angle + halfArc - halfArc * 2 * tailFrac;

    const rOut = range * scaleR * (0.84 + Math.min(1, p * 2.4) * 0.16);
    const bodyInnerR = 14;
    const bladeThick = Math.min(rOut - bodyInnerR, (isCross ? 26 : 22) * thickMult * (1 - p * 0.28));
    const rBladeIn = Math.max(bodyInnerR, rOut - bladeThick);

    // 1) Full connected close-range swath sweeping directly from the Pokémon's body outward
    ctx.save();
    const swathGrad = ctx.createRadialGradient(0, 0, bodyInnerR, 0, 0, rOut);
    swathGrad.addColorStop(0, `rgba(${swathRgb}, 0.06)`);
    swathGrad.addColorStop(0.55, `rgba(${swathRgb}, 0.28)`);
    swathGrad.addColorStop(1, `rgba(${steelRgb}, 0.56)`);
    ctx.fillStyle = swathGrad;
    ctx.beginPath();
    ctx.arc(0, 0, rOut - 1, startA, endA, false);
    ctx.arc(0, 0, bodyInnerR, endA, startA, true);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    const buildCrescentPath = (outerR: number, innerR: number) => {
      ctx.beginPath();
      ctx.arc(0, 0, outerR, startA, endA, false);
      const midA = (startA + endA) * 0.5;
      const tipX1 = Math.cos(endA) * outerR;
      const tipY1 = Math.sin(endA) * outerR;
      const midInX = Math.cos(midA) * innerR;
      const midInY = Math.sin(midA) * innerR;
      const tipX0 = Math.cos(startA) * outerR;
      const tipY0 = Math.sin(startA) * outerR;
      ctx.quadraticCurveTo(
        (tipX1 + midInX) * 0.52,
        (tipY1 + midInY) * 0.52,
        midInX,
        midInY
      );
      ctx.quadraticCurveTo(
        (tipX0 + midInX) * 0.52,
        (tipY0 + midInY) * 0.52,
        tipX0,
        tipY0
      );
      ctx.closePath();
    };

    // 2) Outer dark GBA contrast silhouette
    buildCrescentPath(rOut + 2.5, Math.max(bodyInnerR, rBladeIn - 2));
    ctx.fillStyle = outlineCol;
    ctx.fill();

    // 3) Vivid blade body
    buildCrescentPath(rOut, rBladeIn);
    ctx.fillStyle = midCol;
    ctx.fill();

    // 4) Bright inner razor steel / ghost-flame band
    buildCrescentPath(rOut - 1, rOut - bladeThick * 0.52);
    ctx.fillStyle = brightCol;
    ctx.fill();

    // 5) Blinding white razor leading edge
    ctx.strokeStyle = isCeruledge ? '#E0F2FE' : '#FFFFFF';
    ctx.lineWidth = isCross ? 3.2 : 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, rOut - 1.5, startA, endA, false);
    ctx.stroke();

    // 6) Physical arm-blade flash connecting directly to the blade tip
    const leadA = dir > 0 ? endA : startA;
    ctx.save();
    ctx.strokeStyle = isCeruledge ? (isShiny ? '#FEF08A' : '#C4B5FD') : '#FFFFFF';
    ctx.lineWidth = isCross ? 2.6 : 2.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(Math.cos(leadA) * 12, Math.sin(leadA) * 12);
    ctx.lineTo(Math.cos(leadA) * (rOut - 1), Math.sin(leadA) * (rOut - 1));
    ctx.stroke();
    ctx.restore();

    // 7) Crisp GBA speed-spark / spectral flame pixels at the blade tip
    const lx = Math.round(Math.cos(leadA) * (rOut - 2));
    const ly = Math.round(Math.sin(leadA) * (rOut - 2));
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(lx - 3, ly - 3, 6, 6);
    ctx.fillStyle = brightCol;
    ctx.fillRect(
      Math.round(Math.cos(leadA - dir * 0.18) * (rOut - 7)) - 2,
      Math.round(Math.sin(leadA - dir * 0.18) * (rOut - 7)) - 2,
      4,
      4
    );
    if (isCeruledge) {
      ctx.fillStyle = midCol;
      ctx.fillRect(
        Math.round(Math.cos(leadA - dir * 0.34) * (rOut - 10)) - 2,
        Math.round(Math.sin(leadA - dir * 0.34) * (rOut - 10)) - 2,
        4,
        4
      );
    }
  };

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.globalAlpha = alpha;

  if (isCross) {
    // Twin crossing blades forming an explosive close-range cleave
    drawScytheSweep(1, 1.06, 1.08, 0);
    drawScytheSweep(-1, 0.96, 1.0, 0.08);
  } else {
    drawScytheSweep(sweepDir, 1.0, 1.0, 0);
  }

  ctx.restore();
}


