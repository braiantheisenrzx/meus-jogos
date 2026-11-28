import { createContext, useContext, useEffect, type ReactNode } from 'react';
import type { GbaExtraTypeId } from './types';

export type AppLanguage = 'pt-BR' | 'en' | 'es';

export const DEFAULT_LANGUAGE: AppLanguage = 'pt-BR';

export interface LanguageOption {
  code: AppLanguage;
  short: string;
  label: string;
  sublabel: string;
}

export const LANGUAGE_OPTIONS: readonly LanguageOption[] = [
  { code: 'pt-BR', short: 'PT', label: 'Português (BR)', sublabel: 'Brasil' },
  { code: 'en', short: 'EN', label: 'English', sublabel: 'US / UK' },
  { code: 'es', short: 'ES', label: 'Español', sublabel: 'LatAm / ES' },
] as const;

export function isValidLanguage(value: unknown): value is AppLanguage {
  return value === 'pt-BR' || value === 'en' || value === 'es';
}

export function getLocaleForLanguage(lang: AppLanguage): string {
  if (lang === 'en') return 'en-US';
  if (lang === 'es') return 'es-ES';
  return 'pt-BR';
}

export type ElementalTypeId = GbaExtraTypeId | 'fairy';

export const TYPE_LABELS_I18N: Record<ElementalTypeId, Record<AppLanguage, string>> = {
  normal: { 'pt-BR': 'Normal', en: 'Normal', es: 'Normal' },
  fire: { 'pt-BR': 'Fogo', en: 'Fire', es: 'Fuego' },
  water: { 'pt-BR': 'Água', en: 'Water', es: 'Agua' },
  grass: { 'pt-BR': 'Planta', en: 'Grass', es: 'Planta' },
  electric: { 'pt-BR': 'Elétrico', en: 'Electric', es: 'Eléctrico' },
  ice: { 'pt-BR': 'Gelo', en: 'Ice', es: 'Hielo' },
  fighting: { 'pt-BR': 'Lutador', en: 'Fighting', es: 'Lucha' },
  poison: { 'pt-BR': 'Veneno', en: 'Poison', es: 'Veneno' },
  ground: { 'pt-BR': 'Terra', en: 'Ground', es: 'Tierra' },
  flying: { 'pt-BR': 'Voador', en: 'Flying', es: 'Volador' },
  psychic: { 'pt-BR': 'Psíquico', en: 'Psychic', es: 'Psíquico' },
  bug: { 'pt-BR': 'Inseto', en: 'Bug', es: 'Bicho' },
  rock: { 'pt-BR': 'Pedra', en: 'Rock', es: 'Roca' },
  ghost: { 'pt-BR': 'Fantasma', en: 'Ghost', es: 'Fantasma' },
  dragon: { 'pt-BR': 'Dragão', en: 'Dragon', es: 'Dragón' },
  dark: { 'pt-BR': 'Sombrio', en: 'Dark', es: 'Siniestro' },
  steel: { 'pt-BR': 'Aço', en: 'Steel', es: 'Acero' },
  fairy: { 'pt-BR': 'Fada', en: 'Fairy', es: 'Hada' },
};

export function getLocalizedTypeLabel(type: ElementalTypeId, lang: AppLanguage): string {
  return TYPE_LABELS_I18N[type]?.[lang] ?? TYPE_LABELS_I18N.normal[lang];
}

type TranslationPair = { en: string; es: string };

/**
 * Dictionary keyed by the canonical pt-BR string.
 * Supports `{var}` placeholders. When lang === 'pt-BR', the key itself is returned.
 */
const TRANSLATIONS: Record<string, TranslationPair> = {
  // === Navigation & Core App ===
  'Masmorra de Ondas': { en: 'Wave Dungeon', es: 'Mazmorra de Oleadas' },
  'Jogar': { en: 'Play', es: 'Jugar' },
  'Loja': { en: 'Shop', es: 'Tienda' },
  'Ranking': { en: 'Ranking', es: 'Ranking' },
  'Bestiário': { en: 'Bestiary', es: 'Bestiario' },
  'Build': { en: 'Build', es: 'Build' },
  'Todos': { en: 'All', es: 'Todos' },
  'Entrar': { en: 'Sign In', es: 'Entrar' },
  'Sair': { en: 'Sign Out', es: 'Salir' },
  'Tela': { en: 'Display', es: 'Pantalla' },
  'Concluir': { en: 'Done', es: 'Listo' },
  'Fechar': { en: 'Close', es: 'Cerrar' },
  'Continuar': { en: 'Continue', es: 'Continuar' },
  'Início': { en: 'Home', es: 'Inicio' },
  'Ativado': { en: 'On', es: 'Activado' },
  'Desativado': { en: 'Off', es: 'Desactivado' },
  'Padrão': { en: 'Default', es: 'Estándar' },
  'Personalizado': { en: 'Custom', es: 'Personalizado' },
  'Resetar': { en: 'Reset', es: 'Restablecer' },
  'Restaurar Padrão': { en: 'Reset Defaults', es: 'Restaurar Valores' },

  // === Display Settings Modal ===
  'Tela, Rotação e Interface': {
    en: 'Display, Language & Interface',
    es: 'Pantalla, Idioma e Interfaz',
  },
  'Idioma': { en: 'Language', es: 'Idioma' },
  'Idioma da Interface': { en: 'Interface Language', es: 'Idioma de la Interfaz' },
  'Português (BR) é o padrão': {
    en: 'Brazilian Portuguese is the default',
    es: 'Portugués (BR) es el predeterminado',
  },
  'Tamanho da Tela (Zoom)': { en: 'Screen Size (Zoom)', es: 'Tamaño de Pantalla (Zoom)' },
  '85% Mais visão': { en: '85% Wider view', es: '85% Más visión' },
  '100% Padrão': { en: '100% Default', es: '100% Estándar' },
  '120% Mais perto': { en: '120% Closer', es: '120% Más cerca' },
  'Rotação da Tela': { en: 'Screen Rotation', es: 'Rotación de Pantalla' },
  'Gire sem virar o aparelho': {
    en: 'Rotate without turning device',
    es: 'Gira sin voltear el dispositivo',
  },
  'Auto': { en: 'Auto', es: 'Auto' },
  'Horizontal': { en: 'Landscape', es: 'Horizontal' },
  'Normal': { en: 'Normal', es: 'Normal' },
  'Deitado': { en: 'Rotated', es: 'Girado' },
  'Invertido': { en: 'Flipped', es: 'Invertido' },
  'Transparência da Interface': {
    en: 'Interface Transparency',
    es: 'Transparencia de la Interfaz',
  },
  'Transparente': { en: 'Transparent', es: 'Transparente' },
  'Sólida': { en: 'Solid', es: 'Sólida' },
  'Deixa a barra superior, os botões de Super/Dash e os joysticks mais discretos durante a partida.':
    {
      en: 'Makes the top HUD bar, Super/Dash buttons, and virtual joysticks more subtle during gameplay.',
      es: 'Hace la barra superior, los botones de Super/Dash y los joysticks más discretos durante la partida.',
    },
  'Joysticks e Botões': { en: 'Joysticks & Buttons', es: 'Joysticks y Botones' },
  'Tamanho dos Joysticks (Andar / Atirar)': {
    en: 'Joystick Size (Move / Aim)',
    es: 'Tamaño de Joysticks (Mover / Disparar)',
  },
  'Tamanho dos Botões (Super, Dash e Topo)': {
    en: 'Button Size (Super, Dash & Top)',
    es: 'Tamaño de Botones (Super, Dash y Superior)',
  },
  'Realocar e Ajustar na Tela': {
    en: 'Reposition & Resize on Screen',
    es: 'Reubicar y Ajustar en Pantalla',
  },
  'Modo para Daltônicos': { en: 'Colorblind Mode', es: 'Modo para Daltónicos' },
  'Ajusta barras de vida, status, ramos da árvore e alertas de dano para paleta de alto contraste (azul, amarelo e laranja) com bordas tracejadas.':
    {
      en: 'Adjusts health bars, status badges, skill tree branches, and damage alerts to a high-contrast palette (blue, yellow, orange) with dashed borders.',
      es: 'Ajusta barras de vida, estados, ramas del árbol y alertas de daño a una paleta de alto contraste (azul, amarillo y naranja) con bordes discontinuos.',
    },
  'Vida / Aliado': { en: 'HP / Ally', es: 'Vida / Aliado' },
  'Super ▲': { en: 'Super ▲', es: 'Súper ▲' },
  'Dano / Alerta': { en: 'Damage / Alert', es: 'Daño / Alerta' },
  'Reduzir Movimento dos Pokémon': {
    en: 'Reduce Pokémon Motion',
    es: 'Reducir Movimiento Pokémon',
  },
  'Diminui animações de passos, balanço, sombras detalhadas e partículas extras para melhorar o desempenho (FPS).':
    {
      en: 'Reduces walk cycles, sway animations, detailed shadows, and extra particles to improve FPS performance.',
      es: 'Reduce animaciones de pasos, balanceo, sombras detalladas y partículas extra para mejorar el rendimiento (FPS).',
    },

  // === Control Layout Editor ===
  'Arraste os controles para realocar': {
    en: 'Drag controls to reposition',
    es: 'Arrastra los controles para reubicarlos',
  },
  'Resetar Tudo': { en: 'Reset All', es: 'Restablecer Todo' },
  'Joystick Andar': { en: 'Move Joystick', es: 'Joystick Mover' },
  'Joystick Atirar': { en: 'Aim Joystick', es: 'Joystick Disparar' },
  'Botão Super': { en: 'Super Button', es: 'Botón Super' },
  'Botão Dash': { en: 'Dash Button', es: 'Botón Dash' },
  'Botões do Topo': { en: 'Top Buttons', es: 'Botones Superiores' },
  'ANDAR': { en: 'MOVE', es: 'MOVER' },
  'ATIRAR': { en: 'AIM', es: 'DISPARAR' },
  'TOPO': { en: 'TOP', es: 'MENÚ' },

  // === Title Overlay ===
  'Fangame sem fins lucrativos · Sprites PMDCollab': {
    en: 'Non-profit fangame · PMDCollab Sprites',
    es: 'Fangame sin fines de lucro · Sprites PMDCollab',
  },
  'Sobreviva às Ondas da Masmorra': {
    en: 'Survive the Dungeon Waves',
    es: 'Sobrevive a las Oleadas de la Mazmorra',
  },
  'Mire com o mouse e segure o clique esquerdo (ou use os 2 joysticks no mobile), acumule 10.000 pts e libere Evoluções, Megas e Gigantamax.':
    {
      en: 'Aim with the mouse and hold left-click (or use dual joysticks on mobile), reach 10,000 pts and unlock Evolutions, Megas, and Gigantamax.',
      es: 'Apunta con el ratón y mantén clic izquierdo (o usa los 2 joysticks en móvil), acumula 10.000 pts y desbloquea Evoluciones, Megas y Gigamax.',
    },
  'Escolha seu explorador ({unlocked}/{total})': {
    en: 'Choose your explorer ({unlocked}/{total})',
    es: 'Elige tu explorador ({unlocked}/{total})',
  },
  'Inicia com Pikachu · Escolha na Pokébola': {
    en: 'Starts with Pikachu · Choose in Poké Ball',
    es: 'Empieza con Pikachu · Elige en la Poké Ball',
  },
  'Pesquisar Pokémon, tipo ou golpe...': {
    en: 'Search Pokémon, type, or move...',
    es: 'Buscar Pokémon, tipo o ataque...',
  },
  'Nenhum Pokémon encontrado com esse filtro.': {
    en: 'No Pokémon found with this filter.',
    es: 'No se encontró ningún Pokémon con este filtro.',
  },
  'Evoluções / Megas / Shiny na Loja': {
    en: 'Evolutions / Megas / Shiny in Shop',
    es: 'Evoluciones / Megas / Shiny en la Tienda',
  },
  'Modo História': { en: 'Story Mode', es: 'Modo Historia' },
  '{count} Mapas Novos': { en: '{count} New Maps', es: '{count} Mapas Nuevos' },
  '{count}× Concluído': { en: '{count}× Completed', es: '{count}× Completado' },
  'Campanha': { en: 'Campaign', es: 'Campaña' },
  '{count} capítulos com mapas, inimigos e chefes inéditos (sem Lendários ou Míticos).': {
    en: '{count} chapters with original maps, enemies, and bosses (no Legendaries or Mythicals).',
    es: '{count} capítulos con mapas, enemigos y jefes inéditos (sin Legendarios ni Singulares).',
  },
  'Comece com Pikachu, encontre a Pokébola Perdida e vença os {count} capítulos (sem Lendários/Míticos) para ganhar 1 Pokémon novo!':
    {
      en: 'Start with Pikachu, find the Lost Poké Ball, and beat all {count} chapters (no Legendaries/Mythicals) to unlock 1 new Pokémon!',
      es: '¡Empieza con Pikachu, encuentra la Poké Ball Perdida y supera los {count} capítulos (sin Legendarios/Singulares) para ganar 1 Pokémon nuevo!',
    },
  'Árvore de Habilidades': { en: 'Skill Tree', es: 'Árbol de Habilidades' },
  '3 Ramos · Sem TMs · Esquiva Exclusiva': {
    en: '3 Branches · No TMs · Exclusive Dodge',
    es: '3 Ramas · Sin MTs · Esquiva Exclusiva',
  },
  'Sem TMs nem melhorias da loja · Evolua Dano/Status (Veneno, Fogo, Gelo), Defesa/Resistência Super Efetiva e Mobilidade/Dash com Esquiva.':
    {
      en: 'No TMs or shop upgrades · Evolve Damage/Status (Poison, Burn, Ice), Defense/Super-Effective Resistance, and Mobility/Dash with Dodge.',
      es: 'Sin MTs ni mejoras de tienda · Evoluciona Daño/Estados (Veneno, Fuego, Hielo), Defensa/Resistencia Súper Efectiva y Movilidad/Dash con Esquiva.',
    },
  'Novo Modo': { en: 'New Mode', es: 'Nuevo Modo' },
  'Masmorra': { en: 'Dungeon', es: 'Mazmorra' },
  'Clássico': { en: 'Classic', es: 'Clásico' },
  'Mapa amplo, TMs e chefes a cada 3 ondas.': {
    en: 'Large map, TMs, and bosses every 3 waves.',
    es: 'Mapa amplio, MTs y jefes cada 3 oleadas.',
  },
  'Arena': { en: 'Arena', es: 'Arena' },
  'Solo / Co-op 2–3': { en: 'Solo / Co-op 2–3', es: 'Solo / Coop 2–3' },
  'Local aberto, salas públicas/privadas e chefes 2× HP no Co-op.': {
    en: 'Open arena, public/private rooms, and 2× HP bosses in Co-op.',
    es: 'Arena abierta, salas públicas/privadas y jefes con 2× PS en Coop.',
  },
  'PvP': { en: 'PvP', es: 'JcJ' },
  '3 Rodadas · 2–3J': { en: '3 Rounds · 2–3P', es: '3 Rondas · 2–3J' },
  'Local aberto · Duelos equilibrados em 3 rodadas.': {
    en: 'Open arena · Balanced 3-round duels.',
    es: 'Arena abierta · Duelos equilibrados a 3 rondas.',
  },
  'Defesa do Ovo': { en: 'Egg Defense', es: 'Defensa del Huevo' },
  'Bloqueado': { en: 'Locked', es: 'Bloqueado' },
  'Tower Defense temporariamente bloqueado.': {
    en: 'Tower Defense temporarily locked.',
    es: 'Tower Defense temporalmente bloqueado.',
  },
  'Iniciar Modo História': { en: 'Start Story Mode', es: 'Iniciar Modo Historia' },
  'Iniciar Árvore de Habilidades': {
    en: 'Start Skill Tree Mode',
    es: 'Iniciar Árbol de Habilidades',
  },
  'Abrir Salas PvP (3 Rodadas)': {
    en: 'Open PvP Rooms (3 Rounds)',
    es: 'Abrir Salas JcJ (3 Rondas)',
  },
  'Proteger o Ovo': { en: 'Protect the Egg', es: 'Proteger el Huevo' },
  'Iniciar Arena Solo': { en: 'Start Solo Arena', es: 'Iniciar Arena Solo' },
  'Iniciar Expedição': { en: 'Start Expedition', es: 'Iniciar Expedición' },
  'Ver Mapa dos {count} Capítulos (Escolher Capítulo)': {
    en: 'View {count}-Chapter Map (Choose Chapter)',
    es: 'Ver Mapa de los {count} Capítulos (Elegir Capítulo)',
  },
  'Arena Co-op (2–3 Jogadores · Salas & Códigos)': {
    en: 'Co-op Arena (2–3 Players · Rooms & Codes)',
    es: 'Arena Coop (2–3 Jugadores · Salas y Códigos)',
  },
  '{score} pts prontos para converter (+{coins} moedas na Loja)': {
    en: '{score} pts ready to convert (+{coins} coins in Shop)',
    es: '{score} pts listos para convertir (+{coins} monedas en la Tienda)',
  },
  'Recorde: {score} pts': { en: 'Best: {score} pts', es: 'Récord: {score} pts' },
  'Onda {wave}': { en: 'Wave {wave}', es: 'Oleada {wave}' },
  'munição': { en: 'ammo', es: 'munición' },
  'munições': { en: 'ammo', es: 'municiones' },

  // === Game HUD ===
  'CRÍTICO': { en: 'CRITICAL', es: 'CRÍTICO' },
  'Árvore': { en: 'Tree', es: 'Árbol' },
  'Rodada {round}/{max}': { en: 'Round {round}/{max}', es: 'Ronda {round}/{max}' },
  'Cap. {curr}/{total}': { en: 'Ch. {curr}/{total}', es: 'Cap. {curr}/{total}' },
  'Nv.{level}': { en: 'Lv.{level}', es: 'Nv.{level}' },
  'mun.': { en: 'ammo', es: 'mun.' },
  'ATIVO': { en: 'ACTIVE', es: 'ACTIVO' },
  'SUPER': { en: 'SUPER', es: 'SÚPER' },
  'Dash': { en: 'Dash', es: 'Dash' },
  '(Você)': { en: '(You)', es: '(Tú)' },
  'CAÍDO': { en: 'DOWN', es: 'CAÍDO' },
  'Você foi eliminado nesta rodada · Aguardando a próxima rodada...': {
    en: 'You were eliminated this round · Waiting for the next round...',
    es: 'Fuiste eliminado en esta ronda · Esperando la siguiente ronda...',
  },
  'Você caiu! Um aliado pode se aproximar para reviver você (ou aguarde o fim da onda).': {
    en: 'You are down! An ally can get close to revive you (or wait for the wave to end).',
    es: '¡Has caído! Un aliado puede acercarse para revivirte (o espera al fin de la oleada).',
  },
  'Aguardando {count} aliado escolher melhoria...': {
    en: 'Waiting for {count} ally to choose an upgrade...',
    es: 'Esperando a que {count} aliado elija mejora...',
  },
  'Aguardando {count} aliados escolherem melhoria...': {
    en: 'Waiting for {count} allies to choose an upgrade...',
    es: 'Esperando a que {count} aliados elijan mejora...',
  },
  '★ MEGA CHEFE · TEMPESTADE DELTA': {
    en: '★ MEGA BOSS · DELTA STREAM',
    es: '★ MEGA JEFE · RÁFAGA DELTA',
  },
  'FÚRIA': { en: 'ENRAGED', es: 'FURIA' },
  '★ ALERTA DE MEGA CHEFE · ONDA {wave} ★': {
    en: '★ MEGA BOSS ALERT · WAVE {wave} ★',
    es: '★ ALERTA DE MEGA JEFE · OLEADA {wave} ★',
  },
  'Todos os inimigos recuaram diante da Tempestade Delta!': {
    en: 'All enemies retreated before the Delta Stream!',
    es: '¡Todos los enemigos retrocedieron ante la Ráfaga Delta!',
  },
  'Capítulo {wave} · Guardião: {boss}': {
    en: 'Chapter {wave} · Guardian: {boss}',
    es: 'Capítulo {wave} · Guardián: {boss}',
  },
  'Capítulo {wave} · {zone}': {
    en: 'Chapter {wave} · {zone}',
    es: 'Capítulo {wave} · {zone}',
  },
  'Onda {wave} · Chefes: {boss}': {
    en: 'Wave {wave} · Bosses: {boss}',
    es: 'Oleada {wave} · Jefes: {boss}',
  },
  'Onda {wave} · Chefe: {boss}': {
    en: 'Wave {wave} · Boss: {boss}',
    es: 'Oleada {wave} · Jefe: {boss}',
  },
  'Onda {wave} · {zone}': {
    en: 'Wave {wave} · {zone}',
    es: 'Oleada {wave} · {zone}',
  },
  '{count} restam': { en: '{count} left', es: 'quedan {count}' },
  'WASD · Esq. Atirar · Dir./Q Super · Espaço Dash · T Árvore': {
    en: 'WASD · L-Click Shoot · R-Click/Q Super · Space Dash · T Tree',
    es: 'WASD · Clic Izq. Disparar · Der./Q Súper · Espacio Dash · T Árbol',
  },
  'WASD · Esq. Atirar · Dir./Q Super · Espaço Dash': {
    en: 'WASD · L-Click Shoot · R-Click/Q Super · Space Dash',
    es: 'WASD · Clic Izq. Disparar · Der./Q Súper · Espacio Dash',
  },

  // === Pause & Game Over Modals ===
  'Jogo Pausado': { en: 'Game Paused', es: 'Juego en Pausa' },
  'Encerrar Run e Pegar Pontos': {
    en: 'End Run & Claim Points',
    es: 'Finalizar y Cobrar Puntos',
  },
  'Reiniciar Modo História': { en: 'Restart Story Mode', es: 'Reiniciar Modo Historia' },
  'Reiniciar Árvore': { en: 'Restart Skill Tree', es: 'Reiniciar Árbol' },
  'Voltar ao Lobby PvP': { en: 'Back to PvP Lobby', es: 'Volver al Lobby JcJ' },
  'Reiniciar Defesa': { en: 'Restart Defense', es: 'Reiniciar Defensa' },
  'Reiniciar Arena': { en: 'Restart Arena', es: 'Reiniciar Arena' },
  'Reiniciar Expedição': { en: 'Restart Expedition', es: 'Reiniciar Expedición' },
  'Som: Ligado': { en: 'Sound: On', es: 'Sonido: Activado' },
  'Som: Desligado': { en: 'Sound: Off', es: 'Sonido: Desactivado' },
  'Voltar ao Início (Desistir)': {
    en: 'Return to Title (Quit)',
    es: 'Volver al Inicio (Abandonar)',
  },
  'História Concluída!': { en: 'Story Completed!', es: '¡Historia Completada!' },
  'Jornada Encerrada': { en: 'Journey Ended', es: 'Viaje Finalizado' },
  'Fim da Jornada': { en: 'End of Journey', es: 'Fin del Viaje' },
  'Vitória no PvP!': { en: 'PvP Victory!', es: '¡Victoria en JcJ!' },
  'PvP Encerrado': { en: 'PvP Ended', es: 'JcJ Finalizado' },
  'Empate no PvP!': { en: 'PvP Draw!', es: '¡Empate en JcJ!' },
  'Vencedor: {name}': { en: 'Winner: {name}', es: 'Ganador: {name}' },
  'Ovo Protegido! Rodada 150': { en: 'Egg Protected! Round 150', es: '¡Huevo Protegido! Ronda 150' },
  'Vitória na Arena! Rodada 150': { en: 'Arena Victory! Round 150', es: '¡Victoria en Arena! Ronda 150' },
  'Vitória na Árvore! Rodada 150': {
    en: 'Skill Tree Victory! Round 150',
    es: '¡Victoria en Árbol! Ronda 150',
  },
  'Vitória na Árvore! Rodada 250': {
    en: 'Skill Tree Victory! Round 250',
    es: '¡Victoria en Árbol! Ronda 250',
  },
  'Vitória! Rodada 150 Concluída': {
    en: 'Victory! Round 150 Cleared',
    es: '¡Victoria! Ronda 150 Completada',
  },
  'Vitória! Rodada 250 Concluída': {
    en: 'Victory! Round 250 Cleared',
    es: '¡Victoria! Ronda 250 Completada',
  },
  'Run Encerrada': { en: 'Run Ended', es: 'Partida Finalizada' },
  'O Ovo Rachou!': { en: 'The Egg Cracked!', es: '¡El Huevo se Rompió!' },
  'Fim da Arena': { en: 'Arena Over', es: 'Fin de la Arena' },
  'Fim da Árvore': { en: 'Skill Tree Run Over', es: 'Fin del Árbol' },
  'Fim da Expedição': { en: 'Expedition Over', es: 'Fin de la Expedición' },
  'Campeão da Campanha · {total}/{total} Mapas Completos': {
    en: 'Campaign Champion · {total}/{total} Maps Cleared',
    es: 'Campeón de Campaña · {total}/{total} Mapas Completados',
  },
  'Campeão das {total} Rodadas!': {
    en: 'Champion of {total} Rounds!',
    es: '¡Campeón de las {total} Rondas!',
  },
  'Campeão Supremo · Novo Recorde': {
    en: 'Supreme Champion · New Record',
    es: 'Campeón Supremo · Nuevo Récord',
  },
  'Campeão da Rodada 150': { en: 'Round 150 Champion', es: 'Campeón de la Ronda 150' },
  'Campeão da Rodada 250': { en: 'Round 250 Champion', es: 'Campeón de la Ronda 250' },
  'Pontos Coletados · Novo Recorde': {
    en: 'Points Claimed · New Record',
    es: 'Puntos Cobrados · Nuevo Récord',
  },
  'Pontos Coletados com Segurança': {
    en: 'Points Safely Claimed',
    es: 'Puntos Cobrados con Seguridad',
  },
  'Novo Recorde Pessoal': { en: 'New Personal Best', es: 'Nuevo Récord Personal' },
  'Pontuação Final': { en: 'Final Score', es: 'Puntuación Final' },
  '≈ +{coins} moedas na Loja': { en: '≈ +{coins} coins in Shop', es: '≈ +{coins} monedas en Tienda' },
  'Capítulo & KOs': { en: 'Chapter & KOs', es: 'Capítulo y KOs' },
  'Rodadas Vencidas': { en: 'Rounds Won', es: 'Rondas Ganadas' },
  'Onda & KOs': { en: 'Wave & KOs', es: 'Oleada y KOs' },
  'eliminações': { en: 'eliminations', es: 'eliminaciones' },
  'derrotados': { en: 'defeated', es: 'derrotados' },
  'Moedas Coletadas': { en: 'Coins Collected', es: 'Monedas Recogidas' },
  '+{coins} bônus de conquistas': {
    en: '+{coins} achievement bonus',
    es: '+{coins} bono de logros',
  },
  'Vencedor da Partida': { en: 'Match Winner', es: 'Ganador de la Partida' },
  'Chefes Vencidos': { en: 'Bosses Defeated', es: 'Jefes Derrotados' },
  'Conquista Desbloqueada!': { en: 'Achievement Unlocked!', es: '¡Logro Desbloqueado!' },
  '{count} Conquistas Desbloqueadas!': {
    en: '{count} Achievements Unlocked!',
    es: '¡{count} Logros Desbloqueados!',
  },
  'Ver Skins': { en: 'View Skins', es: 'Ver Aspectos' },
  'Ver Ranking': { en: 'View Ranking', es: 'Ver Ranking' },
  'Publicar': { en: 'Publish', es: 'Publicar' },
  'Enviando...': { en: 'Sending...', es: 'Enviando...' },
  'Abrir Salas PvP': { en: 'Open PvP Rooms', es: 'Abrir Salas JcJ' },
  'Jogar novamente': { en: 'Play Again', es: 'Jugar de nuevo' },

  // === Skill Tree Modal ===
  'Origem': { en: 'Origin', es: 'Origen' },
  'Pontos (PH)': { en: 'Points (SP)', es: 'Puntos (PH)' },
  'Chefe derrotado! Você recebeu +2 Pontos de Habilidade.': {
    en: 'Boss defeated! You received +2 Skill Points.',
    es: '¡Jefe derrotado! Recibiste +2 Puntos de Habilidad.',
  },
  'Subiu de nível! Escolha um nó em uma das 3 ramificações.': {
    en: 'Level up! Pick a node in one of the 3 branches.',
    es: '¡Subiste de nivel! Elige un nodo en una de las 3 ramas.',
  },
  'Toque em um nó para inspecionar e investir Pontos de Habilidade.': {
    en: 'Tap any node to inspect and invest Skill Points.',
    es: 'Toca un nodo para inspeccionar e invertir Puntos de Habilidad.',
  },
  'Mobilidade, Dash & Esquiva': {
    en: 'Mobility, Dash & Dodge',
    es: 'Movilidad, Dash y Esquiva',
  },
  'Defesa & Resistência': { en: 'Defense & Resistance', es: 'Defensa y Resistencia' },
  'Ataque & Status': { en: 'Attack & Status', es: 'Ataque y Estados' },
  'Nível {rank}/{max}': { en: 'Rank {rank}/{max}', es: 'Nivel {rank}/{max}' },
  ' · Ápice do Ramo': { en: ' · Branch Apex', es: ' · Ápice de Rama' },
  ' · Nó Principal': { en: ' · Keystone', es: ' · Nodo Clave' },
  'Efeito por nível': { en: 'Effect per rank', es: 'Efecto por nivel' },
  'Núcleo Ativo · Escolha um dos 3 Ramos': {
    en: 'Core Active · Choose one of the 3 Branches',
    es: 'Núcleo Activo · Elige una de las 3 Ramas',
  },
  'Habilidade no Nível Máximo': { en: 'Skill at Max Rank', es: 'Habilidad al Nivel Máximo' },
  'Sem Pontos de Habilidade · Suba de nível ou vença chefes': {
    en: 'No Skill Points · Level up or defeat bosses',
    es: 'Sin Puntos de Habilidad · Sube de nivel o vence jefes',
  },
  'Desbloquear Habilidade (1 PH)': {
    en: 'Unlock Skill (1 SP)',
    es: 'Desbloquear Habilidad (1 PH)',
  },
  'Evoluir para Nível {rank} (1 PH)': {
    en: 'Upgrade to Rank {rank} (1 SP)',
    es: 'Mejorar a Nivel {rank} (1 PH)',
  },
  'Bônus Ativos da Árvore': { en: 'Active Tree Bonuses', es: 'Bonos Activos del Árbol' },
  'Sem TMs · Sem Loja': { en: 'No TMs · No Shop', es: 'Sin MTs · Sin Tienda' },
  'Dano': { en: 'Damage', es: 'Daño' },
  'Crítico': { en: 'Crit', es: 'Crítico' },
  'Veneno (PSN)': { en: 'Poison (PSN)', es: 'Veneno (PSN)' },
  'Queimar (BRN)': { en: 'Burn (BRN)', es: 'Quemar (BRN)' },
  'Gelo (FRZ)': { en: 'Freeze (FRZ)', es: 'Hielo (FRZ)' },
  'Vida Bônus': { en: 'Bonus HP', es: 'Vida Extra' },
  'Res. Super Ef.': { en: 'Super Eff. Res.', es: 'Res. Súper Ef.' },
  'Defesa Geral': { en: 'Armor / Def.', es: 'Defensa Gral.' },
  'Velocidade': { en: 'Move Speed', es: 'Velocidad' },
  'Recarga Dash': { en: 'Dash Cooldown', es: 'Recarga Dash' },
  'Esquiva (Super Ef. / Letal)': {
    en: 'Dodge (Super Eff. / Lethal)',
    es: 'Esquiva (Súper Ef. / Letal)',
  },
  'Fechar Árvore': { en: 'Close Skill Tree', es: 'Cerrar Árbol' },

  // === Level Up / Boss Reward / Arena Upgrade Modals ===
  'Subiu para o Nível {level}': { en: 'Reached Level {level}', es: 'Subiste al Nivel {level}' },
  'Escolha um Golpe (TM) ou Item Tático para {name}. Atributos vêm ao derrotar Chefes.': {
    en: 'Choose a Move (TM) or Tactical Item for {name}. Attributes come from defeating Bosses.',
    es: 'Elige un Ataque (MT) u Objeto Táctico para {name}. Los atributos llegan al vencer Jefes.',
  },
  'Tecla {num}': { en: 'Key {num}', es: 'Tecla {num}' },
  'Mega Chefe Derrotado ★ (#{count})': {
    en: 'Mega Boss Defeated ★ (#{count})',
    es: 'Mega Jefe Derrotado ★ (#{count})',
  },
  'Chefe #{count} Derrotado': { en: 'Boss #{count} Defeated', es: 'Jefe #{count} Derrotado' },
  'Escolha 1 melhoria de atributo para fortalecer seu explorador.': {
    en: 'Choose 1 attribute upgrade to strengthen your explorer.',
    es: 'Elige 1 mejora de atributo para fortalecer a tu explorador.',
  },
  'Chefe da Onda {wave} Derrotado': {
    en: 'Wave {wave} Boss Defeated',
    es: 'Jefe de la Oleada {wave} Derrotado',
  },
  'Onda {wave} Concluída': { en: 'Wave {wave} Cleared', es: 'Oleada {wave} Completada' },
  'Melhoria da Arena': { en: 'Arena Upgrade', es: 'Mejora de la Arena' },
  'Antes da Onda {wave} · HP: {hp}/{maxHp}': {
    en: 'Before Wave {wave} · HP: {hp}/{maxHp}',
    es: 'Antes de la Oleada {wave} · PS: {hp}/{maxHp}',
  },
  'Maximize os 4 atributos até Nv. {max} para evoluir {name} e liberar novos níveis!': {
    en: 'Max all 4 stats to Lv. {max} to evolve {name} and unlock higher levels!',
    es: '¡Maximiza los 4 atributos al Nv. {max} para evolucionar a {name} y liberar más niveles!',
  },
  'MÁX': { en: 'MAX', es: 'MÁX' },

  // === Gameplay Tips & Loading Overlay ===
  'Dica para Iniciantes': { en: 'Beginner Tip', es: 'Consejo Inicial' },
  'Dica de Jogabilidade': { en: 'Gameplay Tip', es: 'Consejo de Juego' },
  'Outra': { en: 'Next', es: 'Otro' },
  'Outra dica': { en: 'Another tip', es: 'Otro consejo' },
  'Começar agora': { en: 'Start now', es: 'Empezar ahora' },
  'Preparando Modo História · Cap. 1': {
    en: 'Preparing Story Mode · Ch. 1',
    es: 'Preparando Modo Historia · Cap. 1',
  },
  'Preparando Árvore de Habilidades': {
    en: 'Preparing Skill Tree Mode',
    es: 'Preparando Árbol de Habilidades',
  },
  'Preparando Defesa do Ovo': { en: 'Preparing Egg Defense', es: 'Preparando Defensa del Huevo' },
  'Preparando Arena da Clareira': {
    en: 'Preparing Glade Arena',
    es: 'Preparando Arena del Claro',
  },
  'Entrando na Masmorra': { en: 'Entering the Dungeon', es: 'Entrando en la Mazmorra' },
  'Trilha Dourada · Encontre a Pokébola Perdida': {
    en: 'Golden Trail · Find the Lost Poké Ball',
    es: 'Senda Dorada · Encuentra la Poké Ball Perdida',
  },
  'Sem TMs nem melhorias da loja · 3 Ramos & Esquiva Exclusiva': {
    en: 'No TMs or shop upgrades · 3 Branches & Exclusive Dodge',
    es: 'Sin MTs ni mejoras de tienda · 3 Ramas y Esquiva Exclusiva',
  },
  'Santuário do Ovo Pokémon · Estilo Bloons TD': {
    en: 'Pokémon Egg Sanctuary · Tower Defense Style',
    es: 'Santuario del Huevo Pokémon · Estilo Tower Defense',
  },
  'Carregando Trilha Dourada e capítulos...': {
    en: 'Loading Golden Trail and chapters...',
    es: 'Cargando Senda Dorada y capítulos...',
  },
  'Acendendo constelação de 3 ramos...': {
    en: 'Lighting up the 3-branch constellation...',
    es: 'Encendiendo la constelación de 3 ramas...',
  },
  'Preparando trilha e torres Pokémon...': {
    en: 'Preparing path and Pokémon towers...',
    es: 'Preparando sendero y torres Pokémon...',
  },
  'Carregando exploradores e golpes...': {
    en: 'Loading explorers and moves...',
    es: 'Cargando exploradores y ataques...',
  },

  // === Side Panels (Shop, Ranking, Bestiary) ===
  'Loja da Guilda': { en: 'Guild Shop', es: 'Tienda del Gremio' },
  'Converta pontos · Pokémon, Skins, Shiny & Treino': {
    en: 'Convert points · Pokémon, Skins, Shiny & Training',
    es: 'Convierte puntos · Pokémon, Aspectos, Shiny y Entrenamiento',
  },
  'Converter Pontos em Moedas': {
    en: 'Convert Points to Coins',
    es: 'Convertir Puntos en Monedas',
  },
  'Treino': { en: 'Training', es: 'Entreno' },
  'Skins': { en: 'Skins', es: 'Aspectos' },
  'Shiny': { en: 'Shiny', es: 'Shiny' },
  'Gacha': { en: 'Gacha', es: 'Gacha' },
  'Global': { en: 'Global', es: 'Global' },
  'Semanal': { en: 'Weekly', es: 'Semanal' },
  'Por Tipo': { en: 'By Type', es: 'Por Tipo' },
  'Conquistas': { en: 'Achievements', es: 'Logros' },
  'Bestiário & Conquistas': { en: 'Bestiary & Achievements', es: 'Bestiario y Logros' },
  'Build da Expedição': { en: 'Expedition Build', es: 'Build de Expedición' },

  // === Offline 100% & PWA ===
  'Jogar 100% Offline': { en: 'Play 100% Offline', es: 'Jugar 100% Sin Internet' },
  'Pronto Offline': { en: 'Offline Ready', es: 'Listo Offline' },
  'Baixar Pacote Offline': { en: 'Download Offline Pack', es: 'Descargar Paquete Offline' },
  'Baixando ({done}/{total})...': {
    en: 'Downloading ({done}/{total})...',
    es: 'Descargando ({done}/{total})...',
  },
  'Atualizar Cache Offline': { en: 'Refresh Offline Cache', es: 'Actualizar Caché Offline' },
  'Salva mapas, ícones e sprites dos Pokémon no aparelho para jogar sem internet (História, Árvore, Masmorra, Arena Solo e Loja).':
    {
      en: 'Saves maps, icons, and Pokémon sprites on your device to play with zero internet (Story, Skill Tree, Dungeon, Solo Arena, and Shop).',
      es: 'Guarda mapas, iconos y sprites de Pokémon en tu dispositivo para jugar sin internet (Historia, Árbol, Mazmorra, Arena Solo y Tienda).',
    },
  '{cached} arquivos em cache · Salvo localmente': {
    en: '{cached} files cached · Saved locally',
    es: '{cached} archivos en caché · Guardado localmente',
  },
  'Conecte-se à internet para baixar sprites extras.': {
    en: 'Connect to the internet to download extra sprites.',
    es: 'Conéctate a internet para descargar sprites adicionales.',
  },
  'Modo Offline — Jogo 100% jogável (dados locais)': {
    en: 'Offline Mode — 100% playable (local save)',
    es: 'Modo Sin Internet — 100% jugable (guardado local)',
  },
  'Sem internet · Modos solo funcionam normalmente': {
    en: 'Offline · Solo modes work normally',
    es: 'Sin internet · Modos solo funcionan normalmente',
  },
  'Requer internet para salas online (Co-op / PvP)': {
    en: 'Requires internet for online rooms (Co-op / PvP)',
    es: 'Requiere internet para salas online (Coop / JcJ)',
  },
  'Baixar App': { en: 'Install App', es: 'Instalar App' },
  'Instalando...': { en: 'Installing...', es: 'Instalando...' },
  'Atualizar': { en: 'Update', es: 'Actualizar' },
  'Atualizando...': { en: 'Updating...', es: 'Actualizando...' },
  'Instalar na Tela Inicial': {
    en: 'Install on Home Screen',
    es: 'Instalar en Pantalla de Inicio',
  },
  'App Mobile': { en: 'Offline App', es: 'App Offline' },
  'Crie um atalho tipo APK no celular para jogar em tela cheia e 100% offline direto da tela inicial.':
    {
      en: 'Add a home screen shortcut to play fullscreen and 100% offline anytime.',
      es: 'Crea un acceso directo en el móvil para jugar en pantalla completa y 100% sin internet.',
    },
  'Abrindo...': { en: 'Opening...', es: 'Abriendo...' },
  'Instalar': { en: 'Install', es: 'Instalar' },
  'Como Baixar': { en: 'How to Install', es: 'Cómo Instalar' },
  'Baixar Masmorra de Ondas': {
    en: 'Install Wave Dungeon',
    es: 'Instalar Mazmorra de Oleadas',
  },
  'Atalho nativo na tela inicial · Funciona 100% offline': {
    en: 'Native home screen shortcut · Works 100% offline',
    es: 'Acceso directo nativo · Funciona 100% sin internet',
  },
  'Instalar Aplicativo Agora': { en: 'Install App Now', es: 'Instalar Aplicación Ahora' },
  'Entendi': { en: 'Got it', es: 'Entendido' },
  'Nova atualização pronta!': { en: 'New update ready!', es: '¡Nueva actualización lista!' },
  'Atualizar agora': { en: 'Update now', es: 'Actualizar ahora' },
  'Link copiado!': { en: 'Link copied!', es: '¡Enlace copiado!' },
  'Copiar link para abrir no navegador': {
    en: 'Copy link to open in browser',
    es: 'Copiar enlace para abrir en el navegador',
  },
  'Desbloqueie {names} primeiro': {
    en: 'Unlock {names} first',
    es: 'Desbloquea {names} primero',
  },
  ' ou ': { en: ' or ', es: ' o ' },
  'desbloqueadas': { en: 'unlocked', es: 'desbloqueadas' },
  'Progresso de Evoluções ({name})': {
    en: 'Evolution Progress ({name})',
    es: 'Progreso de Evoluciones ({name})',
  },
  '10.000 pts com {name}!': {
    en: '10,000 pts with {name}!',
    es: '¡10.000 pts con {name}!',
  },
  'Skins de Evolução, Mega e Gigantamax desbloqueadas na Loja.': {
    en: 'Evolution, Mega, and Gigantamax skins unlocked in the Shop.',
    es: 'Aspectos de Evolución, Mega y Gigamax desbloqueados en la Tienda.',
  },
  'Recompensa Única do Modo História!': {
    en: 'Unique Story Mode Reward!',
    es: '¡Recompensa Única del Modo Historia!',
  },
  '{name} Desbloqueado!': {
    en: '{name} Unlocked!',
    es: '¡{name} Desbloqueado!',
  },
  'Agora disponível permanentemente na sua coleção para jogar.': {
    en: 'Now permanently available in your collection to play.',
    es: 'Ahora disponible permanentemente en tu colección para jugar.',
  },
  'conquistas': { en: 'achievements', es: 'logros' },
  'Dificuldade': { en: 'Difficulty', es: 'Dificultad' },
  'Fácil': { en: 'Easy', es: 'Fácil' },
  'Difícil': { en: 'Hard', es: 'Difícil' },
  'Inimigos: {hp} Vida · {dmg} Dano · Pontuação: {score}': {
    en: 'Enemies: {hp} HP · {dmg} DMG · Score: {score}',
    es: 'Enemigos: {hp} Vida · {dmg} Daño · Puntos: {score}',
  },
  'Bônus de Pontos': { en: 'Score Bonus', es: 'Bono de Puntos' },
  'Modo Offline — o ranking online sincroniza quando você reconectar.': {
    en: 'Offline Mode — online rankings sync when you reconnect.',
    es: 'Modo Sin Internet — el ranking online se sincroniza al reconectar.',
  },
};

const CANVAS_TEXT_MAP: Record<string, TranslationPair> = {
  ANDAR: { en: 'MOVE', es: 'MOVER' },
  ATIRAR: { en: 'AIM', es: 'DISPARAR' },
  'SUPER EFETIVO!': { en: 'SUPER EFFECTIVE!', es: '¡SÚPER EFECTIVO!' },
  'SUPER EFETIVO ▲': { en: 'SUPER EFFECTIVE ▲', es: '¡SÚPER EFECTIVO ▲' },
  'Pouco efetivo': { en: 'Not very effective', es: 'Poco efectivo' },
  'Pouco efetivo ▼': { en: 'Not very effective ▼', es: 'Poco efectivo ▼' },
  'ACORDOU!': { en: 'WOKE UP!', es: '¡DESPERTÓ!' },
  'ESQUIVOU!': { en: 'DODGED!', es: '¡ESQUIVÓ!' },
  'ESQUIVA LETAL!': { en: 'LETHAL DODGE!', es: '¡ESQUIVA LETAL!' },
  'EXECUTADO!': { en: 'EXECUTED!', es: '¡EJECUTADO!' },
  'CAÍDO! Aguarde resgate!': { en: 'DOWN! Wait for revive!', es: '¡CAÍDO! ¡Espera rescate!' },
};

export function translateString(
  lang: AppLanguage,
  ptKey: string,
  params?: Record<string, string | number>
): string {
  const entry = TRANSLATIONS[ptKey];
  let out = lang === 'pt-BR' ? ptKey : entry ? entry[lang] : ptKey;
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      out = out.split(`{${k}}`).join(String(v));
    }
  }
  return out;
}

/**
 * Translates short canvas / combat callouts dynamically inside engine.ts.
 */
export function translateGameText(text: string, lang: AppLanguage): string {
  if (lang === 'pt-BR') return text;
  const direct = CANVAS_TEXT_MAP[text] ?? TRANSLATIONS[text];
  if (direct) return direct[lang];

  if (text.includes('ARMADURA')) {
    return text.replace('ARMADURA', lang === 'en' ? 'ARMOR' : 'ARMADURA');
  }
  if (text.includes('SUPER ▲')) {
    return text.replace('SUPER ▲', lang === 'en' ? 'SUPER ▲' : 'SÚPER ▲');
  }
  if (text.includes('SUPER!')) {
    return text.replace('SUPER!', lang === 'en' ? 'SUPER!' : '¡SÚPER!');
  }
  if (text.includes('RESIST.')) {
    return text.replace('RESIST.', lang === 'en' ? 'RESIST.' : 'RESIST.');
  }
  if (text.includes('(CAÍDO)')) {
    return text.replace('(CAÍDO)', lang === 'en' ? '(DOWN)' : '(CAÍDO)');
  }
  return text;
}

interface I18nContextValue {
  lang: AppLanguage;
  locale: string;
  setLang: (next: AppLanguage) => void;
  t: (ptKey: string, params?: Record<string, string | number>) => string;
  typeLabel: (type: ElementalTypeId) => string;
}

const I18nContext = createContext<I18nContextValue>({
  lang: DEFAULT_LANGUAGE,
  locale: 'pt-BR',
  setLang: () => {},
  t: (ptKey, params) => translateString('pt-BR', ptKey, params),
  typeLabel: (type) => getLocalizedTypeLabel(type, 'pt-BR'),
});

export function I18nProvider({
  lang,
  onChangeLang,
  children,
}: {
  lang: AppLanguage;
  onChangeLang: (next: AppLanguage) => void;
  children: ReactNode;
}) {
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
  }, [lang]);

  const value: I18nContextValue = {
    lang,
    locale: getLocaleForLanguage(lang),
    setLang: onChangeLang,
    t: (ptKey, params) => translateString(lang, ptKey, params),
    typeLabel: (type) => getLocalizedTypeLabel(type, lang),
  };

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
