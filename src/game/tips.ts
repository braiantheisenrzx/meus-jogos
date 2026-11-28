import { GameMode, GbaItemId } from './types';

export interface GameplayTip {
  id: string;
  category: 'Combate' | 'Controles' | 'Arena' | 'Masmorra' | 'Defesa do Ovo' | 'História' | 'Árvore' | 'Progressão';
  title: string;
  body: string;
  itemIcon: GbaItemId;
  beginnerFriendly?: boolean;
  preferredMode?: GameMode;
}

export const GAMEPLAY_TIPS: GameplayTip[] = [
  {
    id: 'controls_aim',
    category: 'Controles',
    title: 'Mire e dispare em movimento',
    body: 'No computador, use WASD ou Setas para andar e segure o clique esquerdo para mirar e atirar. No celular, use o joystick esquerdo para mover e o direito para mirar.',
    itemIcon: 'pokeball',
    beginnerFriendly: true,
  },
  {
    id: 'dash_invuln',
    category: 'Combate',
    title: 'Use o Dash para atravessar ataques',
    body: 'Pressione Espaço ou Shift (ou toque em Esquiva) para dar um avanço rápido com breve invulnerabilidade. Ideal para sair de corredores de ataque dos chefes.',
    itemIcon: 'swift_scarf',
    beginnerFriendly: true,
  },
  {
    id: 'super_move',
    category: 'Combate',
    title: 'Carregue o Golpe Super',
    body: 'Cada inimigo derrotado preenche a barra de Super. Ao chegar em 100%, pressione E ou Q para liberar a técnica especial única do seu Pokémon.',
    itemIcon: 'star_piece',
    beginnerFriendly: true,
  },
  {
    id: 'oran_berry_burn',
    category: 'Combate',
    title: 'Frutas Oran curam vida e queimadura',
    body: 'Pegue as Frutas Oran azuis deixadas pelos inimigos para recuperar HP e remover o efeito contínuo de Queimadura (BRN).',
    itemIcon: 'oran_berry',
    beginnerFriendly: true,
  },
  {
    id: 'dungeon_loop',
    category: 'Masmorra',
    title: 'TMs por nível e atributos em Chefes',
    body: 'Na Masmorra, gemas verdes sobem seu nível para liberar novos golpes (TMs) e Relíquias. Chefes surgem a cada 3 ondas e concedem melhorias de atributo.',
    itemIcon: 'tm_electric',
    beginnerFriendly: true,
    preferredMode: 'dungeon',
  },
  {
    id: 'arena_loop',
    category: 'Arena',
    title: 'Arena da Clareira: foco total em combate',
    body: 'Na Arena não há obstáculos nem XP: sobreviva à onda para escolher melhorias de Vida, Ataque, Velocidade ou Frutas Oran, enfrentando um Chefe único a cada 5 ondas.',
    itemIcon: 'power_band',
    beginnerFriendly: true,
    preferredMode: 'arena',
  },
  {
    id: 'arena_evolution',
    category: 'Arena',
    title: 'Maximize tudo para evoluir na Arena',
    body: 'Ao atingir o limite atual em todos os 4 atributos da Arena, seu Pokémon evolui automaticamente na clareira e desbloqueia um novo patamar de melhorias.',
    itemIcon: 'rare_candy',
    preferredMode: 'arena',
  },
  {
    id: 'shop_coins',
    category: 'Progressão',
    title: 'Converta pontos em Moedas na Loja',
    body: 'Toda pontuação acumulada nas partidas pode ser convertida em Moedas na Loja da Guilda para treinar atributos permanentes e desbloquear novos exploradores.',
    itemIcon: 'nugget',
    beginnerFriendly: true,
  },
  {
    id: 'skin_unlock_10k',
    category: 'Progressão',
    title: '10.000 pontos liberam Evoluções e Megas',
    body: 'Acumule 10.000 pontos somados com qualquer Pokémon para desbloquear suas formas de Evolução, Mega Evolução ou Gigantamax na aba de Skins.',
    itemIcon: 'masterball',
  },
  {
    id: 'exploders_voltorb',
    category: 'Combate',
    title: 'Aproveite a explosão de Voltorb e Electrode',
    body: 'Quando o círculo vermelho surgir sob Voltorb ou Electrode, use o Dash para sair da área: a detonação também causa dano alto nos inimigos próximos.',
    itemIcon: 'tm_fire',
  },
  {
    id: 'magnet_pickup',
    category: 'Masmorra',
    title: 'Ímã da Sala coleta todo o mapa',
    body: 'Ao avistar uma gema roxa de Ímã no chão, colete-a para atrair instantaneamente todas as gemas de XP e moedas espalhadas pela masmorra.',
    itemIcon: 'magnet',
    preferredMode: 'dungeon',
  },
  {
    id: 'status_elements',
    category: 'Combate',
    title: 'Cada tipo elemental aplica um efeito',
    body: 'Golpes de Fogo e Dragão causam Queimadura, Gelo pode Congelar inimigos no lugar e ataques de Planta, Fantasma ou Inseto aplicam Veneno contínuo.',
    itemIcon: 'tm_ice',
  },
  {
    id: 'scyther_melee',
    category: 'Combate',
    title: 'Scyther e Ceruledge lutam de perto',
    body: 'Diferente dos atacantes à distância, Scyther e Ceruledge atacam com cortes corpo a corpo em arco que atingem vários inimigos, drenam/envenenam e cortam projéteis.',
    itemIcon: 'quick_claw',
  },
  {
    id: 'separate_rankings',
    category: 'Progressão',
    title: 'Rankings separados por modo',
    body: 'A Masmorra Clássica, a Arena da Clareira e a Defesa do Ovo têm classificações independentes no Ranking. Entre com Google para registrar seus recordes em todos.',
    itemIcon: 'ultraball',
  },
  {
    id: 'td_placement_loops',
    category: 'Defesa do Ovo',
    title: 'Posicione Pokémon nas curvas do caminho',
    body: 'Na Defesa do Ovo, torres perto das curvas em U acertam a mesma horda várias vezes. Evolua suas torres até o nível 4 para liberar Megas e Gigantamax.',
    itemIcon: 'pokeball',
    beginnerFriendly: true,
    preferredMode: 'tower_defense',
  },
  {
    id: 'td_camo_armor',
    category: 'Defesa do Ovo',
    title: 'Atenção a Furtivos e Blindados',
    body: 'Inimigos Furtivos exigem visão especial (Ralts revela para torres próximas, ou use Gengar/Umbreon). Blindados de Pedra e Aço resistem a ataques comuns — use Charmander, Riolu ou evoluções!',
    itemIcon: 'tm_ghost',
    beginnerFriendly: true,
    preferredMode: 'tower_defense',
  },
  {
    id: 'td_speed_auto',
    category: 'Defesa do Ovo',
    title: 'Acelere ondas e gerencie Ouro',
    body: 'Use Velocidade 2× e Auto-Onda para avançar rápido, e invista em Eevee para gerar Ouro bônus ao fim de cada rodada ou guarde para torres Dratini contra Chefes MOAB.',
    itemIcon: 'nugget',
    preferredMode: 'tower_defense',
  },
  {
    id: 'story_lost_pokeball',
    category: 'História',
    title: 'Siga o indicador até a Pokébola Perdida',
    body: 'Na Trilha Dourada você começa com Pikachu. Siga a seta vermelha até encontrar a Pokébola Perdida e escolha qualquer Pokémon disponível para continuar a campanha.',
    itemIcon: 'pokeball',
    beginnerFriendly: true,
    preferredMode: 'story',
  },
  {
    id: 'story_five_maps',
    category: 'História',
    title: 'Explore 20 mapas com chefes inéditos',
    body: 'Enfrente inimigos e chefes exclusivos ao longo de 20 capítulos (sem Pokémon Lendários ou Míticos). Ao completar toda a campanha pela primeira vez, você desbloqueia 1 Pokémon novo que ainda não possui!',
    itemIcon: 'masterball',
    preferredMode: 'story',
  },
  {
    id: 'story_boss_heal',
    category: 'História',
    title: 'O Portal Dimensional restaura sua equipe',
    body: 'Ao derrotar o chefe do capítulo e atravessar o Portal Dimensional, seu Pokémon recupera vida e entra no próximo bioma pronto para o novo desafio.',
    itemIcon: 'oran_berry',
    preferredMode: 'story',
  },
  {
    id: 'skill_tree_three_branches',
    category: 'Árvore',
    title: '3 ramos puros: sem TMs nem melhorias da loja',
    body: 'Na Árvore de Habilidades você começa do zero e investe Pontos de Habilidade (PH) em Ataque & Status (Veneno, Queimadura e Gelo), Defesa & Resistência Super Efetiva ou Mobilidade & Esquiva.',
    itemIcon: 'star_piece',
    beginnerFriendly: true,
    preferredMode: 'skill_tree',
  },
  {
    id: 'skill_tree_dodge_exclusive',
    category: 'Árvore',
    title: 'Esquiva exclusiva contra golpes Letais e Super Efetivos',
    body: 'O ramo azul de Mobilidade desbloqueia a Esquiva exclusiva deste modo: ela dá chance de anular por completo ataques que seriam super efetivos ou letais!',
    itemIcon: 'swift_scarf',
    beginnerFriendly: true,
    preferredMode: 'skill_tree',
  },
  {
    id: 'skill_tree_hotkey_t',
    category: 'Árvore',
    title: 'Abra a Árvore a qualquer momento (Tecla T)',
    body: 'Subir de nível dá +1 PH e derrotar chefes dá +2 PH. Você pode pressionar T ou tocar no botão Árvore no topo da tela para planejar seus caminhos quando quiser.',
    itemIcon: 'rare_candy',
    preferredMode: 'skill_tree',
  },
];

export function pickRandomGameplayTip(options?: {
  isNewPlayer?: boolean;
  excludeId?: string;
  mode?: GameMode;
}): GameplayTip {
  const excludeId = options?.excludeId;
  let pool = GAMEPLAY_TIPS.filter((tip) => tip.id !== excludeId);
  if (pool.length === 0) {
    pool = GAMEPLAY_TIPS;
  }

  if (options?.isNewPlayer) {
    const beginnerPool = pool.filter((tip) => tip.beginnerFriendly);
    if (beginnerPool.length > 0 && Math.random() < 0.72) {
      pool = beginnerPool;
    }
  } else if (options?.mode) {
    const modePool = pool.filter(
      (tip) => !tip.preferredMode || tip.preferredMode === options.mode
    );
    if (modePool.length > 0 && Math.random() < 0.75) {
      pool = modePool;
    }
  }

  const idx = Math.floor(Math.random() * pool.length);
  return pool[idx] ?? GAMEPLAY_TIPS[0];
}
