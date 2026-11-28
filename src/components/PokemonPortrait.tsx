import { useEffect, useState } from 'react';
import { getPokeApiSpriteUrl, getPortraitUrl } from '../game/constants';

interface PokemonPortraitProps {
  dexId: string;
  name: string;
  fallbackColor: string;
  emotion?: 'Normal' | 'Determined' | 'Happy' | 'Pain';
  isShiny?: boolean;
  pokeApiSpriteId?: number;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES = {
  sm: 'w-10 h-10',
  md: 'w-12 h-12',
  lg: 'w-16 h-16',
};

export function PokemonPortrait({
  dexId,
  name,
  fallbackColor,
  emotion = 'Normal',
  isShiny = false,
  pokeApiSpriteId,
  size = 'md',
  className = '',
}: PokemonPortraitProps) {
  // Progressive fallback chain:
  // 0 = PMDCollab portrait (requested emotion, isShiny)
  // 1 = PMDCollab portrait ('Normal', isShiny)
  // 2 = Official PokéAPI sprite (isShiny) — authentic Shiny art for Mega / Gigantamax forms without PMDCollab portraits
  // 3 = PMDCollab portrait ('Normal', non-shiny) with subtle shiny hue tint
  // 4 = monogram fallback
  const [stage, setStage] = useState<0 | 1 | 2 | 3 | 4>(0);

  useEffect(() => {
    setStage(0);
  }, [dexId, emotion, isShiny, pokeApiSpriteId]);

  useEffect(() => {
    if (stage !== 4 || typeof window === 'undefined') return;
    const handleOnline = () => setStage(0);
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [stage]);

  if (stage === 4) {
    return (
      <div
        className={`${SIZE_CLASSES[size]} relative shrink-0 rounded-lg border flex items-center justify-center font-display font-bold text-sm text-[#0B1416] select-none ${
          isShiny ? 'border-amber-300/80' : 'border-white/15'
        } ${className}`}
        style={{ backgroundColor: fallbackColor }}
        aria-label={isShiny ? `${name} Shiny` : name}
      >
        {name.slice(0, 2).toUpperCase()}
      </div>
    );
  }

  const isPokeApiStage = stage === 2 && pokeApiSpriteId !== undefined;
  const effectiveEmotion = stage === 0 ? emotion : 'Normal';
  const useShinyPath = isShiny && stage < 2;
  const imgUrl = isPokeApiStage
    ? getPokeApiSpriteUrl(pokeApiSpriteId, isShiny)
    : getPortraitUrl(dexId, effectiveEmotion, useShinyPath);

  const advanceFallback = () => {
    if (stage === 0) {
      if (emotion !== 'Normal') {
        setStage(1);
      } else if (pokeApiSpriteId !== undefined) {
        setStage(2);
      } else if (isShiny) {
        setStage(3);
      } else {
        setStage(4);
      }
    } else if (stage === 1) {
      if (pokeApiSpriteId !== undefined) {
        setStage(2);
      } else if (isShiny) {
        setStage(3);
      } else {
        setStage(4);
      }
    } else if (stage === 2) {
      setStage(isShiny ? 3 : 4);
    } else {
      setStage(4);
    }
  };

  return (
    <div
      className={`${SIZE_CLASSES[size]} relative shrink-0 rounded-lg overflow-hidden border bg-[#0C1517] flex items-center justify-center ${
        isShiny
          ? 'border-amber-300/75 shadow-[0_0_12px_rgba(251,191,36,0.22)]'
          : 'border-white/15'
      } ${className}`}
    >
      <img
        src={imgUrl}
        alt={isShiny ? `Retrato Shiny de ${name}` : `Retrato de ${name}`}
        referrerPolicy="no-referrer"
        onError={advanceFallback}
        className={`w-full h-full pixelated ${
          isPokeApiStage ? 'object-contain scale-[1.18]' : 'object-cover'
        } ${isShiny && stage === 3 ? 'hue-rotate-30 saturate-125 brightness-105' : ''}`}
      />
      {isShiny && (
        <span
          className="absolute top-0.5 right-0.5 text-[10px] leading-none text-amber-300 drop-shadow-[0_1px_1px_rgba(0,0,0,0.95)] pointer-events-none select-none"
          aria-hidden="true"
        >
          ★
        </span>
      )}
    </div>
  );
}

interface ResilientArtworkProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function ResilientArtwork({
  src,
  alt,
  className = '',
  fallbackLabel,
}: ResilientArtworkProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  useEffect(() => {
    if (!failed || typeof window === 'undefined') return;
    const handleOnline = () => setFailed(false);
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [failed]);

  if (failed) {
    return (
      <div
        className={`bg-gradient-to-br from-[#162925] via-[#101E20] to-[#0B1416] flex items-center justify-center text-xs text-slate-400 ${className}`}
        role="img"
        aria-label={alt}
      >
        {fallbackLabel ?? ''}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
