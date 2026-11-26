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

/**
 * Renders crisp Gen-3 GBA pixel status badges ('BRN', 'PAR', 'FRZ', 'PSN', 'SLP', 'CNF') above afflicted enemies.
 */
export function drawGbaCanvasStatusBadges(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  statuses: Array<'brn' | 'par' | 'frz' | 'psn' | 'slp' | 'cnf'>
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
    const meta = CANVAS_STATUS_STYLE[st];
    ctx.fillStyle = meta.border;
    ctx.fillRect(startX - 1, topY - 1, badgeW + 2, badgeH + 2);
    ctx.fillStyle = meta.bg;
    ctx.fillRect(startX, topY, badgeW, badgeH);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillText(meta.code, startX + badgeW / 2 + 0.5, topY + badgeH / 2 + 1);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(meta.code, startX + badgeW / 2, topY + badgeH / 2 + 0.5);
    startX += badgeW + gap;
  }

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

/**
 * Crisp Gen-3 GBA close-range cleave VFX anchored directly to melee fighters (Scyther, Ceruledge, Aegislash, Sandile).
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
  style: 'scyther' | 'ceruledge' | 'aegislash_spin' | 'sandile_claw' = 'scyther'
): void {
  const alpha = Math.max(0, Math.min(1, progress < 0.28 ? 1 : (1 - progress) / 0.72));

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


