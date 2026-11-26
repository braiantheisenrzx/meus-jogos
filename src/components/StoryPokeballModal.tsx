import { useMemo, useState } from 'react';
import { Check, Search, Sparkles, X } from 'lucide-react';
import { soundEngine } from '../game/audio';
import { STARTERS } from '../game/constants';
import { resolveStarterVisual } from '../game/storage';
import {
  STORY_ALWAYS_AVAILABLE_STARTERS,
  STORY_TOTAL_CHAPTERS,
  isStoryPlayableStarter,
} from '../game/storyMode';
import { PlayerProgress, StarterId } from '../game/types';
import {
  ALL_PLAYABLE_FILTER_TYPES,
  type UploadedTypeIconId,
} from '../game/uploadedIconSheets';
import { GbaItemSprite, GbaTypePlate } from './GbaPixelIcons';
import { PokemonPortrait } from './PokemonPortrait';
import {
  PokemonTypeFilterBar,
  PokemonTypeIcon,
  RpgStatIcon,
} from './UploadedIcons';

interface StoryPokeballModalProps {
  progress: PlayerProgress;
  onChoosePartner: (starterId: StarterId, useShiny: boolean) => void;
}

type FilterTab = 'all' | 'featured' | 'collection';

export function StoryPokeballModal({
  progress,
  onChoosePartner,
}: StoryPokeballModalProps) {
  const availableStarters = useMemo(() => {
    const allowedSet = new Set<StarterId>([
      ...STORY_ALWAYS_AVAILABLE_STARTERS,
      ...progress.unlockedStarters,
    ]);
    return STARTERS.filter((s) => allowedSet.has(s.id) && isStoryPlayableStarter(s.id));
  }, [progress.unlockedStarters]);

  const [selectedId, setSelectedId] = useState<StarterId>(
    availableStarters.some((s) => s.id === progress.selectedStarter)
      ? progress.selectedStarter
      : 'pikachu'
  );
  const [preferShiny, setPreferShiny] = useState<boolean>(
    progress.selectedShiny && progress.unlockedShinies.includes(selectedId)
  );
  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | UploadedTypeIconId>('all');
  const [query, setQuery] = useState('');

  const availableTypeFilters = useMemo(() => {
    const present = new Set(availableStarters.map((s) => s.pokemonType));
    return ALL_PLAYABLE_FILTER_TYPES.filter((t) => present.has(t.id));
  }, [availableStarters]);

  const filteredStarters = useMemo(() => {
    const featuredSet = new Set<StarterId>(STORY_ALWAYS_AVAILABLE_STARTERS);
    const trimmed = query.trim().toLowerCase();
    return availableStarters.filter((s) => {
      if (filterTab === 'featured' && !featuredSet.has(s.id)) return false;
      if (filterTab === 'collection' && !progress.unlockedStarters.includes(s.id)) {
        return false;
      }
      if (typeFilter !== 'all' && s.pokemonType !== typeFilter) {
        return false;
      }
      if (trimmed.length > 0) {
        return (
          s.name.toLowerCase().includes(trimmed) ||
          s.typeLabel.toLowerCase().includes(trimmed) ||
          s.signatureMoveName.toLowerCase().includes(trimmed)
        );
      }
      return true;
    });
  }, [availableStarters, filterTab, progress.unlockedStarters, query, typeFilter]);

  const selectedStarter =
    availableStarters.find((s) => s.id === selectedId) ?? availableStarters[0];
  const canUseShiny = progress.unlockedShinies.includes(selectedStarter.id);
  const effectiveShiny = canUseShiny && preferShiny;
  const visual = resolveStarterVisual(progress, selectedStarter.id, effectiveShiny);

  const handlePickCard = (id: StarterId) => {
    soundEngine.playUi('filter_select');
    setSelectedId(id);
    setPreferShiny(progress.unlockedShinies.includes(id) && preferShiny);
  };

  return (
    <div
      className="absolute inset-0 z-40 bg-[#071012]/88 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="story-pokeball-title"
    >
      <div className="w-full max-w-2xl bg-[#101D21] border border-amber-400/40 rounded-2xl p-4 sm:p-5 shadow-2xl my-auto flex flex-col max-h-[92dvh]">
        {/* Header */}
        <div className="flex items-start gap-3 pb-3.5 border-b border-white/10 shrink-0">
          <div className="w-11 h-11 rounded-xl bg-amber-400/15 border border-amber-300/40 flex items-center justify-center shrink-0">
            <GbaItemSprite item="pokeball" size={28} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-amber-300">
              Pokébola Perdida · Modo História ({STORY_TOTAL_CHAPTERS} Capítulos)
            </p>
            <h2
              id="story-pokeball-title"
              className="font-display text-lg sm:text-xl font-bold text-slate-50 leading-tight mt-0.5"
            >
              Escolha seu Pokémon para o Modo História
            </h2>
            <p className="text-xs text-slate-300 mt-1">
              O Pokémon escolhido sairá da Pokébola Perdida agora e liderará sua jornada pelos {STORY_TOTAL_CHAPTERS} mapas da campanha. Lendários e Míticos ficam bloqueados no Modo História.
            </p>
          </div>
        </div>

        {/* Search & Filter Row */}
        <div className="mt-3 flex flex-col gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0B1417] border border-white/10">
              <button
                type="button"
                onClick={() => setFilterTab('all')}
                className={`min-h-[34px] px-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap inline-flex items-center gap-1.5 ${
                  filterTab === 'all'
                    ? 'bg-[#1A3035] text-amber-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <RpgStatIcon icon="orb" size={14} />
                <span>Todos ({availableStarters.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setFilterTab('featured')}
                className={`min-h-[34px] px-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap inline-flex items-center gap-1.5 ${
                  filterTab === 'featured'
                    ? 'bg-[#1A3035] text-amber-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <RpgStatIcon icon="star" size={14} />
                <span>Iniciais ({STORY_ALWAYS_AVAILABLE_STARTERS.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setFilterTab('collection')}
                className={`min-h-[34px] px-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap inline-flex items-center gap-1.5 ${
                  filterTab === 'collection'
                    ? 'bg-[#1A3035] text-amber-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <RpgStatIcon icon="luck" size={14} />
                <span>Sua Coleção</span>
              </button>
            </div>

            <div className="relative flex-1 min-w-[160px]">
              <Search
                className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar Pokémon ou tipo..."
                className="w-full min-h-[36px] pl-8 pr-8 rounded-xl bg-[#0B1417] border border-white/10 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400/70"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Limpar pesquisa"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 p-0.5 rounded"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <PokemonTypeFilterBar
            types={availableTypeFilters}
            selectedType={typeFilter}
            onSelectType={(next) => {
              soundEngine.playUi('filter_select');
              setTypeFilter(next);
            }}
            compact
          />
        </div>

        {/* Scrollable Pokémon Grid */}
        <div className="mt-3 flex-1 min-h-0 overflow-y-auto panel-scroll pr-1">
          {filteredStarters.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              Nenhum Pokémon encontrado com esse filtro.
            </div>
          ) : (
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
              {filteredStarters.map((st) => {
                const isSelected = st.id === selectedStarter.id;
                const hasShiny = progress.unlockedShinies.includes(st.id);
                const stVisual = resolveStarterVisual(
                  progress,
                  st.id,
                  isSelected ? effectiveShiny : hasShiny
                );
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => handlePickCard(st.id)}
                    className={`relative min-h-[68px] p-1.5 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all focus-visible:outline-2 focus-visible:outline-amber-400 ${
                      isSelected
                        ? 'bg-[#1A3238] border-amber-400 shadow-sm'
                        : 'bg-[#122226] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <PokemonPortrait
                      dexId={stVisual.dexId}
                      pokeApiSpriteId={stVisual.pokeApiSpriteId}
                      name={stVisual.displayName}
                      fallbackColor={
                        (isSelected ? effectiveShiny : hasShiny)
                          ? stVisual.shinyFallbackColor
                          : stVisual.fallbackColor
                      }
                      emotion={isSelected ? 'Happy' : 'Normal'}
                      isShiny={isSelected ? effectiveShiny : hasShiny}
                      size="sm"
                      className="w-9 h-9"
                    />
                    <span className="text-[11px] font-semibold text-slate-100 truncate w-full text-center leading-tight">
                      {stVisual.displayName}
                    </span>
                    <span
                      className="absolute top-1 left-1 opacity-90 pointer-events-none"
                      aria-hidden="true"
                    >
                      <PokemonTypeIcon type={st.pokemonType} size={12} />
                    </span>
                    {isSelected && (
                      <span className="w-4 h-4 rounded-full bg-amber-400 text-[#0B1416] flex items-center justify-center absolute top-1 right-1">
                        <Check className="w-2.5 h-2.5 stroke-[3]" aria-hidden="true" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Selected Pokémon Preview & Primary Confirm CTA */}
        <div className="mt-3.5 pt-3.5 border-t border-white/10 shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <PokemonPortrait
              dexId={visual.dexId}
              pokeApiSpriteId={visual.pokeApiSpriteId}
              name={visual.displayName}
              fallbackColor={
                effectiveShiny ? visual.shinyFallbackColor : visual.fallbackColor
              }
              emotion="Happy"
              isShiny={effectiveShiny}
              size="md"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-display font-bold text-sm text-slate-100">
                  {visual.displayName}
                  {effectiveShiny ? ' ★' : ''}
                </span>
                <GbaTypePlate type={selectedStarter.pokemonType} compact />
                <span className="text-[11px] font-mono-tabular text-slate-300 inline-flex items-center gap-1">
                  <RpgStatIcon icon="hp" size={13} />
                  <span>{selectedStarter.baseHp} HP</span>
                  <span className="text-slate-500">·</span>
                  <RpgStatIcon icon="attack" size={13} />
                  <span>{selectedStarter.baseDamage} ATQ</span>
                </span>
              </div>
              <p className="text-xs text-amber-300 font-medium truncate mt-0.5 flex items-center gap-1">
                <RpgStatIcon icon="lightning" size={13} />
                <span className="truncate">{selectedStarter.signatureMoveName}</span>
                <span className="text-slate-500">·</span>
                <RpgStatIcon icon="star" size={13} />
                <span className="text-sky-300 truncate">Super: {selectedStarter.superMoveName}</span>
              </p>
              <p className="text-[11px] text-slate-300 truncate">
                {selectedStarter.superMoveDesc}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {canUseShiny && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUi(effectiveShiny ? 'toggle_off' : 'toggle_on');
                  setPreferShiny((v) => !v);
                }}
                className={`min-h-[44px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
                  effectiveShiny
                    ? 'bg-amber-400/20 text-amber-200 border-amber-300/60'
                    : 'bg-[#16272B] text-slate-300 border-white/10 hover:text-amber-200'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{effectiveShiny ? 'Shiny' : 'Normal'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                soundEngine.playUi('expedition_start');
                onChoosePartner(selectedStarter.id, effectiveShiny);
              }}
              className="min-h-[46px] px-5 rounded-xl bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-[#0B1416] font-display font-bold text-sm transition-all whitespace-nowrap flex-1 sm:flex-initial focus-visible:outline-2 focus-visible:outline-white"
            >
              Escolher {visual.displayName}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
