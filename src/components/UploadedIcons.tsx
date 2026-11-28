import { useSyncExternalStore } from 'react';
import {
  type UploadedBerryId,
  type UploadedRpgIconId,
  type UploadedTypeIconId,
  getUploadedBerrySprite,
  getUploadedFlowerSprite,
  getUploadedRpgSprite,
  getUploadedSheetsVersion,
  getUploadedTypeSprite,
  subscribeUploadedSheets,
} from '../game/uploadedIconSheets';
import { useI18n } from '../game/i18n';

const TYPE_FALLBACK_COLOR: Record<UploadedTypeIconId, string> = {
  normal: '#94A3B8',
  fire: '#F97316',
  water: '#38BDF8',
  grass: '#4ADE80',
  electric: '#FACC15',
  flying: '#818CF8',
  ground: '#D97706',
  rock: '#B4A171',
  fighting: '#EF4444',
  ice: '#67E8F9',
  poison: '#C084FC',
  bug: '#A3E635',
  ghost: '#A78BFA',
  psychic: '#FB7185',
  dragon: '#3B82F6',
  dark: '#64748B',
  fairy: '#F472B6',
  steel: '#94A3B8',
};

function useUploadedSheetsVersion(): number {
  return useSyncExternalStore(
    subscribeUploadedSheets,
    getUploadedSheetsVersion,
    getUploadedSheetsVersion
  );
}

export function PokemonTypeIcon({
  type,
  size = 18,
  className = '',
  title,
}: {
  type: UploadedTypeIconId;
  size?: number;
  className?: string;
  title?: string;
}) {
  useUploadedSheetsVersion();
  const sprite = getUploadedTypeSprite(type);

  if (!sprite) {
    return (
      <span
        aria-hidden="true"
        title={title}
        className={`inline-block rounded-full shrink-0 ${className}`}
        style={{
          width: size,
          height: size,
          backgroundColor: TYPE_FALLBACK_COLOR[type] ?? '#94A3B8',
          opacity: 0.7,
        }}
      />
    );
  }

  return (
    <img
      src={sprite.dataUrl}
      alt=""
      aria-hidden="true"
      title={title}
      width={size}
      height={size}
      draggable={false}
      className={`inline-block shrink-0 object-contain select-none ${className}`}
      style={{ width: size, height: size }}
    />
  );
}

export function RpgStatIcon({
  icon,
  size = 16,
  className = '',
  title,
}: {
  icon: UploadedRpgIconId;
  size?: number;
  className?: string;
  title?: string;
}) {
  useUploadedSheetsVersion();
  const sprite = getUploadedRpgSprite(icon);

  if (!sprite) {
    return (
      <span
        aria-hidden="true"
        className={`inline-block shrink-0 ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <img
      src={sprite.dataUrl}
      alt=""
      aria-hidden="true"
      title={title}
      width={size}
      height={size}
      draggable={false}
      className={`inline-block shrink-0 object-contain select-none ${className}`}
      style={{
        width: size,
        height: size,
        imageRendering: 'pixelated',
      }}
    />
  );
}

export function BerrySpriteIcon({
  berry = 'oran',
  size = 18,
  className = '',
  title,
}: {
  berry?: UploadedBerryId;
  size?: number;
  className?: string;
  title?: string;
}) {
  useUploadedSheetsVersion();
  const sprite = getUploadedBerrySprite(berry);

  if (!sprite) {
    return (
      <span
        aria-hidden="true"
        className={`inline-block shrink-0 ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <img
      src={sprite.dataUrl}
      alt=""
      aria-hidden="true"
      title={title}
      width={size}
      height={size}
      draggable={false}
      className={`inline-block shrink-0 object-contain select-none ${className}`}
      style={{ width: size, height: size }}
    />
  );
}

export function AmbientFlowerIcon({
  index = 0,
  size = 18,
  className = '',
}: {
  index?: number;
  size?: number;
  className?: string;
}) {
  useUploadedSheetsVersion();
  const sprite = getUploadedFlowerSprite(index);

  if (!sprite) {
    return (
      <span
        aria-hidden="true"
        className={`inline-block shrink-0 ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <img
      src={sprite.dataUrl}
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      draggable={false}
      className={`inline-block shrink-0 object-contain select-none ${className}`}
      style={{
        width: size,
        height: size,
        imageRendering: 'pixelated',
      }}
    />
  );
}

export interface TypeFilterOption {
  id: UploadedTypeIconId;
  label: string;
}

export function PokemonTypeFilterBar({
  types,
  selectedType,
  onSelectType,
  compact = false,
}: {
  types: readonly TypeFilterOption[];
  selectedType: 'all' | UploadedTypeIconId;
  onSelectType: (next: 'all' | UploadedTypeIconId) => void;
  compact?: boolean;
}) {
  const { t, typeLabel } = useI18n();
  return (
    <div
      className="flex items-center gap-1 overflow-x-auto pb-1 panel-scroll"
      role="group"
      aria-label={t('Por Tipo')}
    >
      <button
        type="button"
        onClick={() => onSelectType('all')}
        title={t('Todos')}
        className={`shrink-0 inline-flex items-center gap-1 rounded-lg border font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-amber-400 ${
          compact ? 'min-h-[30px] px-2 text-[11px]' : 'min-h-[34px] px-2.5 text-xs'
        } ${
          selectedType === 'all'
            ? 'bg-amber-400/18 border-amber-400/75 text-amber-200'
            : 'bg-[#0B1417] border-white/10 text-slate-300 hover:border-white/25 hover:text-slate-100'
        }`}
      >
        <RpgStatIcon icon="orb" size={compact ? 14 : 16} />
        <span>{t('Todos')}</span>
      </button>

      {types.map((tp) => {
        const active = selectedType === tp.id;
        const localized = typeLabel(tp.id);
        return (
          <button
            key={tp.id}
            type="button"
            onClick={() => onSelectType(active ? 'all' : tp.id)}
            title={localized}
            aria-pressed={active}
            className={`shrink-0 inline-flex items-center gap-1 rounded-lg border font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-amber-400 ${
              compact ? 'min-h-[30px] px-1.5 text-[11px]' : 'min-h-[34px] px-2 text-xs'
            } ${
              active
                ? 'bg-amber-400/18 border-amber-400/80 text-amber-200'
                : 'bg-[#0B1417] border-white/10 text-slate-300 hover:border-white/25 hover:text-slate-100'
            }`}
          >
            <PokemonTypeIcon type={tp.id} size={compact ? 15 : 17} />
            <span className={compact ? 'hidden sm:inline' : ''}>{localized}</span>
          </button>
        );
      })}
    </div>
  );
}

