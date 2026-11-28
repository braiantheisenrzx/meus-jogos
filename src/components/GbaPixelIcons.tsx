import { GBA_TYPE_META } from '../game/constants';
import { useI18n } from '../game/i18n';
import { GbaExtraTypeId, GbaItemId, GbaStatusId } from '../game/types';
import { PokemonTypeIcon } from './UploadedIcons';

interface GbaTypePlateProps {
  type: GbaExtraTypeId;
  compact?: boolean;
  className?: string;
}

/**
 * Authentic Gen-3 GBA dual-tone pixel-art Type Emblem with elemental icon.
 */
export function GbaTypePlate({ type, compact = false, className = '' }: GbaTypePlateProps) {
  const { typeLabel } = useI18n();
  const meta = GBA_TYPE_META[type] ?? GBA_TYPE_META.normal;
  return (
    <span
      title={typeLabel(type)}
      className={`inline-flex items-center justify-center gap-1 font-mono-tabular font-bold uppercase tracking-wider text-white select-none rounded-[4px] border leading-none ${
        compact ? 'text-[9px] px-1.5 py-[2.5px]' : 'text-[10px] px-2 py-[3.5px]'
      } ${className}`}
      style={{
        background: `linear-gradient(180deg, ${meta.topBg} 0%, ${meta.topBg} 52%, ${meta.bottomBg} 52%, ${meta.bottomBg} 100%)`,
        borderColor: meta.border,
        textShadow: '1px 1px 0px rgba(0, 0, 0, 0.78)',
      }}
    >
      <PokemonTypeIcon type={type} size={compact ? 11 : 13} />
      <span>{meta.code}</span>
    </span>
  );
}

const STATUS_META: Record<
  GbaStatusId,
  { code: string; bg: string; border: string; text?: string }
> = {
  psn: { code: 'PSN', bg: '#B058C8', border: '#6A2E7A' },
  par: { code: 'PAR', bg: '#C8B818', border: '#746B0B' },
  slp: { code: 'SLP', bg: '#989888', border: '#55554C' },
  frz: { code: 'FRZ', bg: '#70A8E8', border: '#385C8A' },
  brn: { code: 'BRN', bg: '#E06848', border: '#823420' },
  cnf: { code: 'CNF', bg: '#EC4899', border: '#831843' },
  fnt: { code: 'FNT', bg: '#B82820', border: '#66120E' },
};

const STATUS_META_COLORBLIND: Record<
  GbaStatusId,
  { code: string; bg: string; border: string; text?: string }
> = {
  psn: { code: 'PSN', bg: '#7E22CE', border: '#E9D5FF', text: '#FFFFFF' },
  par: { code: 'PAR', bg: '#FACC15', border: '#713F12', text: '#0B1416' },
  slp: { code: 'SLP', bg: '#475569', border: '#CBD5E1', text: '#FFFFFF' },
  frz: { code: 'FRZ', bg: '#0284C7', border: '#BAE6FD', text: '#FFFFFF' },
  brn: { code: 'BRN', bg: '#EA580C', border: '#FFEDD5', text: '#FFFFFF' },
  cnf: { code: 'CNF', bg: '#C026D3', border: '#F5D0FE', text: '#FFFFFF' },
  fnt: { code: 'FNT', bg: '#C2410C', border: '#FEF08A', text: '#FEF9C3' },
};

export function GbaStatusPlate({
  status,
  colorblindMode = false,
}: {
  status: GbaStatusId;
  colorblindMode?: boolean;
}) {
  const meta = colorblindMode ? STATUS_META_COLORBLIND[status] : STATUS_META[status];
  const isDarkText = meta.text === '#0B1416';
  return (
    <span
      className="inline-flex items-center justify-center font-mono-tabular text-[9px] font-bold uppercase tracking-wider rounded-[3px] border px-1.5 py-[2px] leading-none select-none"
      style={{
        backgroundColor: meta.bg,
        borderColor: meta.border,
        color: meta.text ?? '#FFFFFF',
        textShadow: isDarkText ? 'none' : '1px 1px 0px rgba(0, 0, 0, 0.75)',
      }}
    >
      {meta.code}
    </span>
  );
}

interface GbaItemSpriteProps {
  item: GbaItemId;
  size?: number;
  className?: string;
}

/**
 * 16x16 crisp-edge pixel-art GBA Item Sprites matching classic Gen-3 inventory & TM discs.
 */
export function GbaItemSprite({ item, size = 24, className = '' }: GbaItemSpriteProps) {
  const renderPixels = () => {
    switch (item) {
      case 'pokeball':
      case 'ultraball':
      case 'masterball':
      case 'premierball': {
        const topColor =
          item === 'masterball'
            ? '#7E22CE'
            : item === 'ultraball'
              ? '#1E293B'
              : item === 'premierball'
                ? '#F8FAFC'
                : '#EF4444';
        const trimColor =
          item === 'masterball'
            ? '#EC4899'
            : item === 'ultraball'
              ? '#FACC15'
              : item === 'premierball'
                ? '#EF4444'
                : '#FCA5A5';
        return (
          <>
            <rect x="4" y="2" width="8" height="1" fill="#0F172A" />
            <rect x="3" y="3" width="10" height="1" fill="#0F172A" />
            <rect x="2" y="4" width="12" height="8" fill="#0F172A" />
            <rect x="3" y="12" width="10" height="1" fill="#0F172A" />
            <rect x="4" y="13" width="8" height="1" fill="#0F172A" />
            {/* Upper dome */}
            <rect x="4" y="3" width="8" height="4" fill={topColor} />
            <rect x="3" y="4" width="10" height="3" fill={topColor} />
            <rect x="5" y="4" width="2" height="2" fill={trimColor} />
            {item === 'ultraball' && <rect x="7" y="3" width="2" height="4" fill="#FACC15" />}
            {item === 'masterball' && <rect x="10" y="4" width="2" height="2" fill="#EC4899" />}
            {/* Lower dome */}
            <rect x="3" y="9" width="10" height="3" fill="#F8FAFC" />
            <rect x="4" y="12" width="8" height="1" fill="#CBD5E1" />
            {/* Center band & button */}
            <rect x="2" y="7" width="12" height="2" fill="#0F172A" />
            <rect x="6" y="6" width="4" height="4" fill="#0F172A" />
            <rect x="7" y="7" width="2" height="2" fill={item === 'premierball' ? '#EF4444' : '#F8FAFC'} />
          </>
        );
      }

      case 'oran_berry':
        return (
          <>
            <rect x="6" y="2" width="4" height="2" fill="#166534" />
            <rect x="7" y="2" width="4" height="2" fill="#4ADE80" />
            <rect x="4" y="4" width="8" height="1" fill="#1E3A8A" />
            <rect x="3" y="5" width="10" height="7" fill="#1E3A8A" />
            <rect x="4" y="12" width="8" height="2" fill="#1E3A8A" />
            <rect x="4" y="5" width="8" height="7" fill="#3B82F6" />
            <rect x="5" y="12" width="6" height="1" fill="#2563EB" />
            <rect x="5" y="6" width="3" height="2" fill="#93C5FD" />
            <rect x="6" y="7" width="1" height="1" fill="#EFF6FF" />
          </>
        );

      case 'nugget':
        return (
          <>
            <rect x="4" y="3" width="8" height="1" fill="#78350F" />
            <rect x="3" y="4" width="10" height="8" fill="#78350F" />
            <rect x="4" y="12" width="8" height="1" fill="#78350F" />
            <rect x="4" y="4" width="8" height="8" fill="#F59E0B" />
            <rect x="5" y="5" width="5" height="4" fill="#FDE047" />
            <rect x="5" y="5" width="2" height="2" fill="#FEF9C3" />
            <rect x="9" y="9" width="3" height="3" fill="#D97706" />
          </>
        );

      case 'magnet':
        return (
          <>
            <rect x="3" y="3" width="4" height="9" fill="#0F172A" />
            <rect x="9" y="3" width="4" height="9" fill="#0F172A" />
            <rect x="3" y="10" width="10" height="4" fill="#0F172A" />
            <rect x="4" y="4" width="2" height="3" fill="#EF4444" />
            <rect x="10" y="4" width="2" height="3" fill="#3B82F6" />
            <rect x="4" y="7" width="2" height="5" fill="#CBD5E1" />
            <rect x="10" y="7" width="2" height="5" fill="#CBD5E1" />
            <rect x="4" y="11" width="8" height="2" fill="#94A3B8" />
          </>
        );

      case 'power_band':
        return (
          <>
            <rect x="3" y="5" width="10" height="6" fill="#7C2D12" />
            <rect x="4" y="6" width="8" height="4" fill="#F97316" />
            <rect x="5" y="6" width="6" height="2" fill="#FDBA74" />
            <rect x="7" y="7" width="2" height="2" fill="#FEF08A" />
            <rect x="2" y="9" width="3" height="4" fill="#EA580C" />
            <rect x="11" y="9" width="3" height="4" fill="#EA580C" />
          </>
        );

      case 'swift_scarf':
        return (
          <>
            <rect x="3" y="4" width="10" height="5" fill="#0369A1" />
            <rect x="4" y="5" width="8" height="3" fill="#38BDF8" />
            <rect x="5" y="5" width="5" height="1" fill="#BAE6FD" />
            <rect x="9" y="8" width="4" height="5" fill="#0284C7" />
            <rect x="10" y="9" width="2" height="3" fill="#7DD3FC" />
          </>
        );

      case 'quick_claw':
        return (
          <>
            <rect x="4" y="2" width="8" height="2" fill="#78350F" />
            <rect x="3" y="4" width="10" height="4" fill="#78350F" />
            <rect x="5" y="8" width="7" height="3" fill="#78350F" />
            <rect x="7" y="11" width="5" height="3" fill="#78350F" />
            <rect x="5" y="3" width="6" height="2" fill="#FDE047" />
            <rect x="4" y="5" width="8" height="2" fill="#F59E0B" />
            <rect x="6" y="7" width="5" height="3" fill="#FACC15" />
            <rect x="8" y="10" width="3" height="3" fill="#FEF9C3" />
            <rect x="5" y="4" width="2" height="1" fill="#FEF9C3" />
          </>
        );

      case 'star_piece':
      case 'rare_candy': {
        const main = item === 'star_piece' ? '#FACC15' : '#38BDF8';
        const light = item === 'star_piece' ? '#FEF9C3' : '#BAE6FD';
        const dark = item === 'star_piece' ? '#B45309' : '#0369A1';
        return (
          <>
            <rect x="7" y="1" width="2" height="14" fill={dark} />
            <rect x="1" y="7" width="14" height="2" fill={dark} />
            <rect x="4" y="4" width="8" height="8" fill={dark} />
            <rect x="7" y="2" width="2" height="12" fill={main} />
            <rect x="2" y="7" width="12" height="2" fill={main} />
            <rect x="5" y="5" width="6" height="6" fill={main} />
            <rect x="6" y="6" width="3" height="3" fill={light} />
          </>
        );
      }

      case 'leftovers':
      case 'reviver_seed':
        return (
          <>
            <rect x="6" y="2" width="4" height="2" fill="#166534" />
            <rect x="7" y="1" width="3" height="2" fill="#4ADE80" />
            <rect x="4" y="4" width="8" height="2" fill="#991B1B" />
            <rect x="5" y="4" width="6" height="2" fill="#EF4444" />
            <rect x="6" y="6" width="4" height="4" fill="#FEF3C7" />
            <rect x="7" y="7" width="1" height="2" fill="#78350F" />
            <rect x="4" y="10" width="8" height="3" fill="#991B1B" />
            <rect x="5" y="10" width="6" height="2" fill="#EF4444" />
          </>
        );

      default: {
        // Authentic Gen-3 Color-Coded TM Discs (matching bottom row of 3868.png)
        const discColors: Record<string, { main: string; rim: string; shine: string }> = {
          tm_electric: { main: '#FACC15', rim: '#A16207', shine: '#FEF9C3' },
          tm_fire: { main: '#FB923C', rim: '#9A3412', shine: '#FFEDD5' },
          tm_grass: { main: '#4ADE80', rim: '#166534', shine: '#DCFCE7' },
          tm_water: { main: '#38BDF8', rim: '#075985', shine: '#E0F2FE' },
          tm_ice: { main: '#67E8F9', rim: '#155E75', shine: '#ECFEFF' },
          tm_ghost: { main: '#C084FC', rim: '#6B21A8', shine: '#F3E8FF' },
          tm_dragon: { main: '#818CF8', rim: '#3730A3', shine: '#E0E7FF' },
          tm_normal: { main: '#CBD5E1', rim: '#475569', shine: '#F8FAFC' },
        };
        const c = discColors[item] ?? discColors.tm_normal;
        return (
          <>
            <rect x="5" y="2" width="6" height="1" fill="#0F172A" />
            <rect x="3" y="3" width="10" height="1" fill="#0F172A" />
            <rect x="2" y="4" width="12" height="8" fill="#0F172A" />
            <rect x="3" y="12" width="10" height="1" fill="#0F172A" />
            <rect x="5" y="13" width="6" height="1" fill="#0F172A" />
            <rect x="5" y="3" width="6" height="10" fill={c.main} />
            <rect x="3" y="5" width="10" height="6" fill={c.main} />
            <rect x="4" y="4" width="8" height="8" fill={c.main} />
            <rect x="4" y="4" width="3" height="2" fill={c.shine} />
            <rect x="9" y="10" width="3" height="2" fill={c.rim} />
            {/* Center hole */}
            <rect x="6" y="6" width="4" height="4" fill="#1E293B" />
            <rect x="7" y="7" width="2" height="2" fill="#0F172A" />
          </>
        );
      }
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={`shrink-0 inline-block ${className}`}
      aria-hidden="true"
    >
      {renderPixels()}
    </svg>
  );
}
