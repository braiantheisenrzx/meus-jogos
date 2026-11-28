import {
  pickAmbientBerryForZone,
  pickAmbientFlowerForZone,
} from './uploadedIconSheets';
import {
  STORY_ACID_STREAMS,
  STORY_BEACH_POOLS,
  STORY_BOG_POOLS,
  STORY_CLOUD_POCKETS,
  STORY_CRYSTAL_SHARDS,
  STORY_GLACIER_SHEETS,
  STORY_HAUNTED_LANTERNS,
  STORY_JUNGLE_THORNS,
  STORY_SPORE_RINGS,
  STORY_VOLCANO_FISSURES,
  STORY_VOLCANO_POOLS,
} from './storyTerrainInteractions';

export type MapObstacleKind = 'rock' | 'fallen_tree' | 'standing_tree';
export type RockVariant = 'boulder' | 'mossy_cluster' | 'crag';
export type FallenTreeVariant = 'mossy_oak' | 'hollow_log' | 'branchy_trunk';
export type StandingTreeVariant = 'oak' | 'pine' | 'ancient_oak';

export interface MapObstacle {
  id: number;
  kind: MapObstacleKind;
  x: number;
  y: number;
  /** Primary solid collision radius (circle for rock & standing_tree trunk, capsule radius for fallen_tree) */
  radius: number;
  /** Bounding radius for viewport culling & broadphase checks */
  cullRadius: number;
  /** Y coordinate used for 3/4 GBA depth sorting against Pokémon sprites */
  sortY: number;
  /** Visual variants */
  rockVariant?: RockVariant;
  fallenVariant?: FallenTreeVariant;
  standingVariant?: StandingTreeVariant;
  /** Canopy visual radius for standing_tree (used for player-behind-canopy fade) */
  canopyRadius?: number;
  /** Capsule endpoints for fallen_tree (in world space) */
  ax?: number;
  ay?: number;
  bx?: number;
  by?: number;
  /** Orientation angle in radians for fallen_tree */
  angle?: number;
  /** Half-length of trunk spine for fallen_tree */
  halfLength?: number;
  /** +1 or -1 flipping visual details */
  flip: 1 | -1;
  /** Deterministic per-obstacle visual seed */
  seed: number;
}

export interface ForestZonePalette {
  // Meadow plain floor
  grassA: string;
  grassB: string;
  grassTuftDark: string;
  grassTuftLight: string;
  dirtDark: string;
  dirtLight: string;
  flowerA: string;
  flowerB: string;
  flowerC: string;
  // Dense forest exterior & canopy foliage
  deepFloor: string;
  forestShade: string;
  foliageOutline: string;
  foliageDeep: string;
  foliageDark: string;
  foliageMid: string;
  foliageLight: string;
  foliageHighlight: string;
  pineDark: string;
  pineMid: string;
  pineLight: string;
  canopyAccent: string;
  // Rocks
  rockOutline: string;
  rockDark: string;
  rockMid: string;
  rockLight: string;
  rockSpec: string;
  mossDark: string;
  mossMid: string;
  mossLight: string;
  // Wood & mushrooms
  barkOutline: string;
  barkDark: string;
  barkMid: string;
  barkLight: string;
  heartDark: string;
  heartLight: string;
  fungusCap: string;
  fungusSpot: string;
}

export function getForestZonePalette(zoneName: string): ForestZonePalette {
  if (zoneName === 'Arena da Clareira') {
    return {
      grassA: '#559436',
      grassB: '#60A33D',
      grassTuftDark: '#386A22',
      grassTuftLight: '#8AD05B',
      dirtDark: '#B78543',
      dirtLight: '#D8A65E',
      flowerA: '#FEF9C3',
      flowerB: '#FFFFFF',
      flowerC: '#FDE68A',
      deepFloor: '#14311B',
      forestShade: 'rgba(10, 32, 16, 0.34)',
      foliageOutline: '#0A2012',
      foliageDeep: '#184423',
      foliageDark: '#266331',
      foliageMid: '#3B8A42',
      foliageLight: '#5FB658',
      foliageHighlight: '#9BE276',
      pineDark: '#1A4E2E',
      pineMid: '#297040',
      pineLight: '#429B59',
      canopyAccent: '#FDE047',
      rockOutline: '#1A2421',
      rockDark: '#4D5C58',
      rockMid: '#70827B',
      rockLight: '#9AB0A6',
      rockSpec: '#D4E2DC',
      mossDark: '#2F6F2E',
      mossMid: '#4C9B3F',
      mossLight: '#84CC5C',
      barkOutline: '#22140D',
      barkDark: '#56311F',
      barkMid: '#7D4A30',
      barkLight: '#A36644',
      heartDark: '#B98354',
      heartLight: '#E3B98A',
      fungusCap: '#EF4444',
      fungusSpot: '#FEF3C7',
    };
  }

  if (zoneName === 'Ruínas Musgosas') {
    return {
      grassA: '#1C4138',
      grassB: '#214A40',
      grassTuftDark: '#14312A',
      grassTuftLight: '#337060',
      dirtDark: '#3A3E36',
      dirtLight: '#4E5448',
      flowerA: '#99F6E4',
      flowerB: '#FEF08A',
      flowerC: '#E2E8F0',
      deepFloor: '#081512',
      forestShade: 'rgba(6, 18, 15, 0.42)',
      foliageOutline: '#061210',
      foliageDeep: '#0B241F',
      foliageDark: '#113A32',
      foliageMid: '#1C5B4D',
      foliageLight: '#2E8570',
      foliageHighlight: '#5EEAD4',
      pineDark: '#0D2F2A',
      pineMid: '#164B43',
      pineLight: '#267367',
      canopyAccent: '#5EEAD4',
      rockOutline: '#0A1317',
      rockDark: '#334452',
      rockMid: '#526878',
      rockLight: '#7D96A8',
      rockSpec: '#BDD1DE',
      mossDark: '#0F5A46',
      mossMid: '#1F8A6B',
      mossLight: '#4ADE80',
      barkOutline: '#15100D',
      barkDark: '#3A2A22',
      barkMid: '#594235',
      barkLight: '#7B5F4C',
      heartDark: '#9A7656',
      heartLight: '#CFAF8C',
      fungusCap: '#38BDF8',
      fungusSpot: '#E0F2FE',
    };
  }

  if (zoneName === 'Bosque do Crepúsculo') {
    return {
      grassA: '#3A3321',
      grassB: '#423A26',
      grassTuftDark: '#2B2517',
      grassTuftLight: '#635636',
      dirtDark: '#4D3725',
      dirtLight: '#694B33',
      flowerA: '#FDBA74',
      flowerB: '#FEF08A',
      flowerC: '#FB7185',
      deepFloor: '#140E09',
      forestShade: 'rgba(18, 10, 6, 0.44)',
      foliageOutline: '#160A07',
      foliageDeep: '#33150E',
      foliageDark: '#592314',
      foliageMid: '#8C3B19',
      foliageLight: '#C2591C',
      foliageHighlight: '#F59E0B',
      pineDark: '#3B1C12',
      pineMid: '#642F18',
      pineLight: '#9A4B22',
      canopyAccent: '#FDE047',
      rockOutline: '#130B0B',
      rockDark: '#3F2D2B',
      rockMid: '#614641',
      rockLight: '#8A675E',
      rockSpec: '#C7A69B',
      mossDark: '#7C2D12',
      mossMid: '#C2410C',
      mossLight: '#FB923C',
      barkOutline: '#150B08',
      barkDark: '#382018',
      barkMid: '#593426',
      barkLight: '#7D4B38',
      heartDark: '#9A6546',
      heartLight: '#D49E76',
      fungusCap: '#F97316',
      fungusSpot: '#FEF08A',
    };
  }

  if (zoneName === 'Clareira Astral') {
    return {
      grassA: '#1C2840',
      grassB: '#21304C',
      grassTuftDark: '#131C2E',
      grassTuftLight: '#364F7A',
      dirtDark: '#262C47',
      dirtLight: '#363E63',
      flowerA: '#93C5FD',
      flowerB: '#E9D5FF',
      flowerC: '#67E8F9',
      deepFloor: '#070B17',
      forestShade: 'rgba(6, 9, 22, 0.48)',
      foliageOutline: '#060814',
      foliageDeep: '#101633',
      foliageDark: '#1B2554',
      foliageMid: '#2D3C7E',
      foliageLight: '#495EB0',
      foliageHighlight: '#93C5FD',
      pineDark: '#131D45',
      pineMid: '#21316E',
      pineLight: '#3852A3',
      canopyAccent: '#C4B5FD',
      rockOutline: '#0A0D1C',
      rockDark: '#2B3157',
      rockMid: '#464E85',
      rockLight: '#6C78BA',
      rockSpec: '#C7D2FE',
      mossDark: '#3B2878',
      mossMid: '#6D4AFF',
      mossLight: '#A5B4FC',
      barkOutline: '#0D0C1C',
      barkDark: '#2E2B4A',
      barkMid: '#48436E',
      barkLight: '#6B6499',
      heartDark: '#827BB0',
      heartLight: '#C4B5FD',
      fungusCap: '#38BDF8',
      fungusSpot: '#F5D0FE',
    };
  }

  if (zoneName === 'Trilha Dourada') {
    return {
      grassA: '#6D8C34',
      grassB: '#7A9C3B',
      grassTuftDark: '#4D6622',
      grassTuftLight: '#A8C858',
      dirtDark: '#B37B3C',
      dirtLight: '#D9A15B',
      flowerA: '#FEF08A',
      flowerB: '#FDBA74',
      flowerC: '#FFFFFF',
      deepFloor: '#2B1F11',
      forestShade: 'rgba(38, 22, 8, 0.34)',
      foliageOutline: '#291408',
      foliageDeep: '#5C2610',
      foliageDark: '#8F3C15',
      foliageMid: '#C75D1C',
      foliageLight: '#E88B28',
      foliageHighlight: '#FACC15',
      pineDark: '#4E3916',
      pineMid: '#785722',
      pineLight: '#A87C2E',
      canopyAccent: '#FEF08A',
      rockOutline: '#261C15',
      rockDark: '#6B5644',
      rockMid: '#91775E',
      rockLight: '#BA9F82',
      rockSpec: '#E6D4BE',
      mossDark: '#4C7324',
      mossMid: '#73A638',
      mossLight: '#A8D45D',
      barkOutline: '#24140C',
      barkDark: '#59321C',
      barkMid: '#7D492C',
      barkLight: '#A36440',
      heartDark: '#C48B54',
      heartLight: '#EBC294',
      fungusCap: '#F59E0B',
      fungusSpot: '#FEF3C7',
    };
  }

  if (zoneName === 'Costa Coralina') {
    return {
      grassA: '#D4B475',
      grassB: '#DFC183',
      grassTuftDark: '#A6874E',
      grassTuftLight: '#EDE0B4',
      dirtDark: '#B89458',
      dirtLight: '#CEAB6D',
      flowerA: '#FB7185',
      flowerB: '#67E8F9',
      flowerC: '#FEF08A',
      deepFloor: '#0A4B5C',
      forestShade: 'rgba(8, 62, 78, 0.30)',
      foliageOutline: '#092B26',
      foliageDeep: '#104A3F',
      foliageDark: '#196B59',
      foliageMid: '#269478',
      foliageLight: '#42BD98',
      foliageHighlight: '#86EFAC',
      pineDark: '#135E4E',
      pineMid: '#1F856C',
      pineLight: '#36B08E',
      canopyAccent: '#67E8F9',
      rockOutline: '#241F29',
      rockDark: '#7C636E',
      rockMid: '#A68592',
      rockLight: '#CFAAB8',
      rockSpec: '#F2DBE3',
      mossDark: '#0E7490',
      mossMid: '#06B6D4',
      mossLight: '#67E8F9',
      barkOutline: '#2B1F16',
      barkDark: '#6B523E',
      barkMid: '#94755C',
      barkLight: '#BD9E82',
      heartDark: '#C9B199',
      heartLight: '#E8D9C8',
      fungusCap: '#F43F5E',
      fungusSpot: '#FFE4E6',
    };
  }

  if (zoneName === 'Cratera Vulcânica') {
    return {
      grassA: '#292023',
      grassB: '#32262A',
      grassTuftDark: '#1A1316',
      grassTuftLight: '#593A34',
      dirtDark: '#47251C',
      dirtLight: '#6E3320',
      flowerA: '#FB923C',
      flowerB: '#FACC15',
      flowerC: '#EF4444',
      deepFloor: '#14090A',
      forestShade: 'rgba(18, 6, 6, 0.50)',
      foliageOutline: '#1A0808',
      foliageDeep: '#3D110E',
      foliageDark: '#691C12',
      foliageMid: '#9E2F16',
      foliageLight: '#D9531E',
      foliageHighlight: '#FBBF24',
      pineDark: '#36181A',
      pineMid: '#592322',
      pineLight: '#8A3628',
      canopyAccent: '#FB923C',
      rockOutline: '#0D090B',
      rockDark: '#261E24',
      rockMid: '#3D3138',
      rockLight: '#5E4C54',
      rockSpec: '#F97316',
      mossDark: '#9A3412',
      mossMid: '#EA580C',
      mossLight: '#FACC15',
      barkOutline: '#120A0A',
      barkDark: '#2E1B18',
      barkMid: '#4A2B24',
      barkLight: '#6E3E31',
      heartDark: '#9A3412',
      heartLight: '#FB923C',
      fungusCap: '#EF4444',
      fungusSpot: '#FDE047',
    };
  }

  if (zoneName === 'Geleira Cristalina') {
    return {
      grassA: '#B8D9EE',
      grassB: '#C7E4F5',
      grassTuftDark: '#82B1CF',
      grassTuftLight: '#EAF6FC',
      dirtDark: '#86B3D1',
      dirtLight: '#9ECAE6',
      flowerA: '#38BDF8',
      flowerB: '#FFFFFF',
      flowerC: '#A5F3FC',
      deepFloor: '#18334A',
      forestShade: 'rgba(18, 52, 82, 0.30)',
      foliageOutline: '#0F2538',
      foliageDeep: '#1E4663',
      foliageDark: '#2D668A',
      foliageMid: '#4D90B5',
      foliageLight: '#85C4E3',
      foliageHighlight: '#F0F9FF',
      pineDark: '#1E4963',
      pineMid: '#327094',
      pineLight: '#6FB4D9',
      canopyAccent: '#E0F2FE',
      rockOutline: '#173047',
      rockDark: '#477BA3',
      rockMid: '#6CA6CF',
      rockLight: '#A8D8F5',
      rockSpec: '#FFFFFF',
      mossDark: '#0284C7',
      mossMid: '#38BDF8',
      mossLight: '#E0F2FE',
      barkOutline: '#1B2838',
      barkDark: '#445970',
      barkMid: '#647F9C',
      barkLight: '#8EAAC7',
      heartDark: '#B4CCE0',
      heartLight: '#EBF5FC',
      fungusCap: '#38BDF8',
      fungusSpot: '#FFFFFF',
    };
  }

  if (zoneName === 'Santuário do Eclipse') {
    return {
      grassA: '#1E1633',
      grassB: '#261C40',
      grassTuftDark: '#130D24',
      grassTuftLight: '#493575',
      dirtDark: '#2E214D',
      dirtLight: '#412E6B',
      flowerA: '#E9D5FF',
      flowerB: '#FDE047',
      flowerC: '#C084FC',
      deepFloor: '#0A0614',
      forestShade: 'rgba(10, 4, 22, 0.50)',
      foliageOutline: '#0B0617',
      foliageDeep: '#1F1240',
      foliageDark: '#361E6B',
      foliageMid: '#58329E',
      foliageLight: '#8354D4',
      foliageHighlight: '#FDE047',
      pineDark: '#241447',
      pineMid: '#3D2275',
      pineLight: '#653CB5',
      canopyAccent: '#FDE047',
      rockOutline: '#0E091C',
      rockDark: '#312454',
      rockMid: '#4E3B82',
      rockLight: '#7A63B8',
      rockSpec: '#FDE68A',
      mossDark: '#6B21A8',
      mossMid: '#A855F7',
      mossLight: '#FDE047',
      barkOutline: '#120B21',
      barkDark: '#2E1F4D',
      barkMid: '#4A3378',
      barkLight: '#6E4FA8',
      heartDark: '#A16207',
      heartLight: '#FDE047',
      fungusCap: '#C084FC',
      fungusSpot: '#FEF08A',
    };
  }

  if (zoneName === 'Selva Esmeralda') {
    return {
      grassA: '#1F5C2F',
      grassB: '#266E38',
      grassTuftDark: '#123D1E',
      grassTuftLight: '#49B55B',
      dirtDark: '#594227',
      dirtLight: '#7D5E38',
      flowerA: '#FDE047',
      flowerB: '#FB7185',
      flowerC: '#34D399',
      deepFloor: '#071F0E',
      forestShade: 'rgba(6, 30, 12, 0.44)',
      foliageOutline: '#051A0A',
      foliageDeep: '#0B3818',
      foliageDark: '#145926',
      foliageMid: '#1E8238',
      foliageLight: '#36B352',
      foliageHighlight: '#86EFAC',
      pineDark: '#0C4725',
      pineMid: '#15703C',
      pineLight: '#28A65E',
      canopyAccent: '#FACC15',
      rockOutline: '#0D1C14',
      rockDark: '#364D40',
      rockMid: '#527360',
      rockLight: '#7AA38B',
      rockSpec: '#C6E3D2',
      mossDark: '#166534',
      mossMid: '#22C55E',
      mossLight: '#86EFAC',
      barkOutline: '#1A1109',
      barkDark: '#472E1A',
      barkMid: '#6E4829',
      barkLight: '#96653C',
      heartDark: '#A87C4F',
      heartLight: '#DEC099',
      fungusCap: '#F97316',
      fungusSpot: '#FEF08A',
    };
  }

  if (zoneName === 'Pântano das Brumas') {
    return {
      grassA: '#243038',
      grassB: '#2B3A42',
      grassTuftDark: '#161F26',
      grassTuftLight: '#4C6B6E',
      dirtDark: '#332C3D',
      dirtLight: '#4A3F59',
      flowerA: '#C084FC',
      flowerB: '#A3E635',
      flowerC: '#94A3B8',
      deepFloor: '#0E1217',
      forestShade: 'rgba(18, 12, 28, 0.50)',
      foliageOutline: '#0D0C17',
      foliageDeep: '#201B36',
      foliageDark: '#342B54',
      foliageMid: '#4F427A',
      foliageLight: '#7663A8',
      foliageHighlight: '#A3E635',
      pineDark: '#1B2E33',
      pineMid: '#2A474F',
      pineLight: '#426F7A',
      canopyAccent: '#C084FC',
      rockOutline: '#0E1017',
      rockDark: '#303442',
      rockMid: '#4A5063',
      rockLight: '#717991',
      rockSpec: '#B6BED6',
      mossDark: '#4D7C0F',
      mossMid: '#84CC16',
      mossLight: '#D9F99D',
      barkOutline: '#121017',
      barkDark: '#2E2938',
      barkMid: '#474054',
      barkLight: '#69607A',
      heartDark: '#6E5A7A',
      heartLight: '#A894B5',
      fungusCap: '#A855F7',
      fungusSpot: '#D9F99D',
    };
  }

  if (zoneName === 'Dunas Escarlates') {
    return {
      grassA: '#B85D34',
      grassB: '#C7693C',
      grassTuftDark: '#873F20',
      grassTuftLight: '#E38B59',
      dirtDark: '#994726',
      dirtLight: '#BA5B34',
      flowerA: '#FDE047',
      flowerB: '#FED7AA',
      flowerC: '#86EFAC',
      deepFloor: '#36140B',
      forestShade: 'rgba(54, 18, 8, 0.36)',
      foliageOutline: '#29120A',
      foliageDeep: '#5C2714',
      foliageDark: '#85391C',
      foliageMid: '#B55128',
      foliageLight: '#DE733C',
      foliageHighlight: '#FDBA74',
      pineDark: '#2D5932',
      pineMid: '#418048',
      pineLight: '#65B06B',
      canopyAccent: '#FDE047',
      rockOutline: '#29100B',
      rockDark: '#6E2F20',
      rockMid: '#994631',
      rockLight: '#C7664C',
      rockSpec: '#F5B59F',
      mossDark: '#3F6212',
      mossMid: '#65A30D',
      mossLight: '#BEF264',
      barkOutline: '#26140C',
      barkDark: '#5C341E',
      barkMid: '#854E2F',
      barkLight: '#B06E46',
      heartDark: '#C98A5B',
      heartLight: '#EDBE98',
      fungusCap: '#F59E0B',
      fungusSpot: '#FEF3C7',
    };
  }

  if (zoneName === 'Caverna de Cristal') {
    return {
      grassA: '#1B253B',
      grassB: '#222F4A',
      grassTuftDark: '#101729',
      grassTuftLight: '#3B5280',
      dirtDark: '#273252',
      dirtLight: '#384873',
      flowerA: '#38BDF8',
      flowerB: '#E879F9',
      flowerC: '#E0F2FE',
      deepFloor: '#090D1A',
      forestShade: 'rgba(8, 12, 28, 0.50)',
      foliageOutline: '#091024',
      foliageDeep: '#162952',
      foliageDark: '#234482',
      foliageMid: '#386BB5',
      foliageLight: '#60A5FA',
      foliageHighlight: '#E0F2FE',
      pineDark: '#261A52',
      pineMid: '#432D8A',
      pineLight: '#7C54CC',
      canopyAccent: '#38BDF8',
      rockOutline: '#0A0F1F',
      rockDark: '#283659',
      rockMid: '#42598A',
      rockLight: '#6D8AC4',
      rockSpec: '#E0F2FE',
      mossDark: '#0369A1',
      mossMid: '#0EA5E9',
      mossLight: '#7DD3FC',
      barkOutline: '#0F1221',
      barkDark: '#2B304D',
      barkMid: '#444C75',
      barkLight: '#6671A6',
      heartDark: '#7C8EC4',
      heartLight: '#BAE6FD',
      fungusCap: '#38BDF8',
      fungusSpot: '#F5D0FE',
    };
  }

  if (zoneName === 'Usina Trovejante') {
    return {
      grassA: '#232B33',
      grassB: '#2B3540',
      grassTuftDark: '#161C21',
      grassTuftLight: '#475766',
      dirtDark: '#363E47',
      dirtLight: '#4B5561',
      flowerA: '#FACC15',
      flowerB: '#38BDF8',
      flowerC: '#FEF08A',
      deepFloor: '#0D1117',
      forestShade: 'rgba(10, 14, 22, 0.48)',
      foliageOutline: '#10151C',
      foliageDeep: '#26303D',
      foliageDark: '#3C4B5E',
      foliageMid: '#586D85',
      foliageLight: '#809BB8',
      foliageHighlight: '#FACC15',
      pineDark: '#2E3A47',
      pineMid: '#47596B',
      pineLight: '#6B8299',
      canopyAccent: '#FDE047',
      rockOutline: '#0D1217',
      rockDark: '#2D3742',
      rockMid: '#4A5969',
      rockLight: '#73889E',
      rockSpec: '#FDE047',
      mossDark: '#CA8A04',
      mossMid: '#EAB308',
      mossLight: '#FEF08A',
      barkOutline: '#14181F',
      barkDark: '#333C47',
      barkMid: '#505D6E',
      barkLight: '#738499',
      heartDark: '#CA8A04',
      heartLight: '#FDE047',
      fungusCap: '#FACC15',
      fungusSpot: '#FFFFFF',
    };
  }

  if (zoneName === 'Jardim dos Cogumelos') {
    return {
      grassA: '#1E2E36',
      grassB: '#253942',
      grassTuftDark: '#121E24',
      grassTuftLight: '#3B636E',
      dirtDark: '#33243B',
      dirtLight: '#4C3657',
      flowerA: '#F472B6',
      flowerB: '#2DD4BF',
      flowerC: '#FDE047',
      deepFloor: '#0B1117',
      forestShade: 'rgba(16, 10, 26, 0.46)',
      foliageOutline: '#170B1E',
      foliageDeep: '#45154A',
      foliageDark: '#752278',
      foliageMid: '#AD34A3',
      foliageLight: '#E05CC6',
      foliageHighlight: '#FBCFE8',
      pineDark: '#124A4F',
      pineMid: '#1C787A',
      pineLight: '#2EB8B0',
      canopyAccent: '#2DD4BF',
      rockOutline: '#141021',
      rockDark: '#3B3054',
      rockMid: '#5C4B80',
      rockLight: '#8772B3',
      rockSpec: '#F5D0FE',
      mossDark: '#0F766E',
      mossMid: '#14B8A6',
      mossLight: '#5EEAD4',
      barkOutline: '#17121F',
      barkDark: '#3C324D',
      barkMid: '#5E4F75',
      barkLight: '#8874A6',
      heartDark: '#A855F7',
      heartLight: '#F472B6',
      fungusCap: '#EC4899',
      fungusSpot: '#5EEAD4',
    };
  }

  if (zoneName === 'Abismo Submerso') {
    return {
      grassA: '#0E334D',
      grassB: '#123F5E',
      grassTuftDark: '#072033',
      grassTuftLight: '#226C99',
      dirtDark: '#16455E',
      dirtLight: '#205D7D',
      flowerA: '#38BDF8',
      flowerB: '#FB7185',
      flowerC: '#67E8F9',
      deepFloor: '#04121F',
      forestShade: 'rgba(4, 18, 34, 0.50)',
      foliageOutline: '#041624',
      foliageDeep: '#0B3554',
      foliageDark: '#125482',
      foliageMid: '#1E7CB8',
      foliageLight: '#38BDF8',
      foliageHighlight: '#BAE6FD',
      pineDark: '#0C4A5E',
      pineMid: '#14748F',
      pineLight: '#22A8C7',
      canopyAccent: '#67E8F9',
      rockOutline: '#061524',
      rockDark: '#1E3C54',
      rockMid: '#315F82',
      rockLight: '#528BB5',
      rockSpec: '#BAE6FD',
      mossDark: '#0E7490',
      mossMid: '#06B6D4',
      mossLight: '#A5F3FC',
      barkOutline: '#0A1E29',
      barkDark: '#234457',
      barkMid: '#396882',
      barkLight: '#5991B0',
      heartDark: '#0284C7',
      heartLight: '#7DD3FC',
      fungusCap: '#FB7185',
      fungusSpot: '#FEF08A',
    };
  }

  if (zoneName === 'Ruínas do Deserto') {
    return {
      grassA: '#B89B5E',
      grassB: '#C7A969',
      grassTuftDark: '#876F3C',
      grassTuftLight: '#E3CB8E',
      dirtDark: '#9C7E44',
      dirtLight: '#BA9856',
      flowerA: '#FDE047',
      flowerB: '#38BDF8',
      flowerC: '#FFFFFF',
      deepFloor: '#2B2010',
      forestShade: 'rgba(40, 28, 12, 0.38)',
      foliageOutline: '#241B0D',
      foliageDeep: '#54401E',
      foliageDark: '#7D602E',
      foliageMid: '#AD8642',
      foliageLight: '#D9AE5B',
      foliageHighlight: '#FEF08A',
      pineDark: '#4D5C2B',
      pineMid: '#70853E',
      pineLight: '#99B356',
      canopyAccent: '#FDE047',
      rockOutline: '#241B0E',
      rockDark: '#6E5734',
      rockMid: '#997C4C',
      rockLight: '#C7A66E',
      rockSpec: '#FEF3C7',
      mossDark: '#A16207',
      mossMid: '#EAB308',
      mossLight: '#FEF08A',
      barkOutline: '#21180B',
      barkDark: '#594222',
      barkMid: '#826133',
      barkLight: '#AD8449',
      heartDark: '#CA8A04',
      heartLight: '#FDE047',
      fungusCap: '#38BDF8',
      fungusSpot: '#FEF08A',
    };
  }

  if (zoneName === 'Pico das Nuvens') {
    return {
      grassA: '#9BBBD4',
      grassB: '#ABC9E0',
      grassTuftDark: '#6C8FA8',
      grassTuftLight: '#DCEEFB',
      dirtDark: '#85A3BA',
      dirtLight: '#A2BFD6',
      flowerA: '#FEF08A',
      flowerB: '#FFFFFF',
      flowerC: '#93C5FD',
      deepFloor: '#284563',
      forestShade: 'rgba(36, 66, 98, 0.28)',
      foliageOutline: '#1E3A54',
      foliageDeep: '#3E6B94',
      foliageDark: '#5B90BD',
      foliageMid: '#86B8E0',
      foliageLight: '#BADDF7',
      foliageHighlight: '#FFFFFF',
      pineDark: '#3A708F',
      pineMid: '#589AC0',
      pineLight: '#8CC9EB',
      canopyAccent: '#FEF08A',
      rockOutline: '#263B52',
      rockDark: '#5E7C99',
      rockMid: '#83A3C2',
      rockLight: '#B5CFE8',
      rockSpec: '#FFFFFF',
      mossDark: '#0284C7',
      mossMid: '#38BDF8',
      mossLight: '#E0F2FE',
      barkOutline: '#2A3542',
      barkDark: '#5C6F82',
      barkMid: '#8096AB',
      barkLight: '#ACC1D6',
      heartDark: '#D4B86A',
      heartLight: '#FEF08A',
      fungusCap: '#FACC15',
      fungusSpot: '#FFFFFF',
    };
  }

  if (zoneName === 'Vale dos Dragões') {
    return {
      grassA: '#2A2238',
      grassB: '#332945',
      grassTuftDark: '#1A1424',
      grassTuftLight: '#584478',
      dirtDark: '#3E2B42',
      dirtLight: '#593D5E',
      flowerA: '#A78BFA',
      flowerB: '#FBBF24',
      flowerC: '#F43F5E',
      deepFloor: '#110B1A',
      forestShade: 'rgba(18, 10, 28, 0.50)',
      foliageOutline: '#140B1F',
      foliageDeep: '#31194A',
      foliageDark: '#4E2875',
      foliageMid: '#723DA8',
      foliageLight: '#9C5ED9',
      foliageHighlight: '#FBBF24',
      pineDark: '#2B1F4D',
      pineMid: '#443278',
      pineLight: '#684DB0',
      canopyAccent: '#FBBF24',
      rockOutline: '#120C1A',
      rockDark: '#382B47',
      rockMid: '#58446E',
      rockLight: '#81669E',
      rockSpec: '#DDD6FE',
      mossDark: '#6D28D9',
      mossMid: '#8B5CF6',
      mossLight: '#C4B5FD',
      barkOutline: '#170E1A',
      barkDark: '#3D2642',
      barkMid: '#613C69',
      barkLight: '#8A5894',
      heartDark: '#B45309',
      heartLight: '#FBBF24',
      fungusCap: '#F43F5E',
      fungusSpot: '#FEF08A',
    };
  }

  if (zoneName === 'Forja de Aço') {
    return {
      grassA: '#2E343B',
      grassB: '#373F47',
      grassTuftDark: '#1C2026',
      grassTuftLight: '#596573',
      dirtDark: '#3D3735',
      dirtLight: '#574D49',
      flowerA: '#2DD4BF',
      flowerB: '#FB923C',
      flowerC: '#E2E8F0',
      deepFloor: '#12151A',
      forestShade: 'rgba(14, 16, 22, 0.52)',
      foliageOutline: '#12161C',
      foliageDeep: '#2C3642',
      foliageDark: '#445363',
      foliageMid: '#63788C',
      foliageLight: '#8BA4BA',
      foliageHighlight: '#2DD4BF',
      pineDark: '#264247',
      pineMid: '#3B666D',
      pineLight: '#58949E',
      canopyAccent: '#FB923C',
      rockOutline: '#111417',
      rockDark: '#353C45',
      rockMid: '#545F6E',
      rockLight: '#7D8C9E',
      rockSpec: '#E2E8F0',
      mossDark: '#0F766E',
      mossMid: '#14B8A6',
      mossLight: '#5EEAD4',
      barkOutline: '#171514',
      barkDark: '#3D3530',
      barkMid: '#5E5149',
      barkLight: '#857367',
      heartDark: '#EA580C',
      heartLight: '#FDBA74',
      fungusCap: '#FB923C',
      fungusSpot: '#FEF08A',
    };
  }

  if (zoneName === 'Floresta Assombrada') {
    return {
      grassA: '#171929',
      grassB: '#1E2136',
      grassTuftDark: '#0D0E1A',
      grassTuftLight: '#363C63',
      dirtDark: '#241F33',
      dirtLight: '#362F4D',
      flowerA: '#C084FC',
      flowerB: '#38BDF8',
      flowerC: '#FDE047',
      deepFloor: '#070812',
      forestShade: 'rgba(6, 6, 18, 0.56)',
      foliageOutline: '#070812',
      foliageDeep: '#161830',
      foliageDark: '#262952',
      foliageMid: '#3D4280',
      foliageLight: '#6067B8',
      foliageHighlight: '#C084FC',
      pineDark: '#1A1636',
      pineMid: '#2D265C',
      pineLight: '#493E91',
      canopyAccent: '#38BDF8',
      rockOutline: '#090914',
      rockDark: '#25263B',
      rockMid: '#3D3F61',
      rockLight: '#606394',
      rockSpec: '#C7D2FE',
      mossDark: '#581C87',
      mossMid: '#9333EA',
      mossLight: '#D8B4FE',
      barkOutline: '#0B0A14',
      barkDark: '#242038',
      barkMid: '#3B3459',
      barkLight: '#5A5085',
      heartDark: '#7E22CE',
      heartLight: '#D8B4FE',
      fungusCap: '#A855F7',
      fungusSpot: '#7DD3FC',
    };
  }

  if (zoneName === 'Cânion Tóxico') {
    return {
      grassA: '#302238',
      grassB: '#3B2A45',
      grassTuftDark: '#1F1526',
      grassTuftLight: '#614570',
      dirtDark: '#2B3624',
      dirtLight: '#3E4F33',
      flowerA: '#A3E635',
      flowerB: '#C084FC',
      flowerC: '#4ADE80',
      deepFloor: '#140B1A',
      forestShade: 'rgba(20, 10, 26, 0.50)',
      foliageOutline: '#150B1C',
      foliageDeep: '#331B42',
      foliageDark: '#522C6B',
      foliageMid: '#78429C',
      foliageLight: '#A262CC',
      foliageHighlight: '#A3E635',
      pineDark: '#294018',
      pineMid: '#436924',
      pineLight: '#6DA638',
      canopyAccent: '#A3E635',
      rockOutline: '#140D1A',
      rockDark: '#3E2D4D',
      rockMid: '#614778',
      rockLight: '#8B69A8',
      rockSpec: '#D9F99D',
      mossDark: '#4D7C0F',
      mossMid: '#84CC16',
      mossLight: '#BEF264',
      barkOutline: '#170F1C',
      barkDark: '#3A2845',
      barkMid: '#5B3F6B',
      barkLight: '#825B96',
      heartDark: '#65A30D',
      heartLight: '#BEF264',
      fungusCap: '#84CC16',
      fungusSpot: '#E9D5FF',
    };
  }

  if (zoneName === 'Cidadela Psíquica') {
    return {
      grassA: '#231D3D',
      grassB: '#2C244D',
      grassTuftDark: '#151129',
      grassTuftLight: '#52448C',
      dirtDark: '#362654',
      dirtLight: '#4D3778',
      flowerA: '#F472B6',
      flowerB: '#FDE047',
      flowerC: '#38BDF8',
      deepFloor: '#0B081A',
      forestShade: 'rgba(14, 8, 30, 0.50)',
      foliageOutline: '#0F0924',
      foliageDeep: '#2A1857',
      foliageDark: '#46298A',
      foliageMid: '#6B42C2',
      foliageLight: '#9A6DF0',
      foliageHighlight: '#F9A8D4',
      pineDark: '#471B4D',
      pineMid: '#752C7D',
      pineLight: '#B048B8',
      canopyAccent: '#FDE047',
      rockOutline: '#100B21',
      rockDark: '#33285C',
      rockMid: '#51418F',
      rockLight: '#7D6BC4',
      rockSpec: '#FBCFE8',
      mossDark: '#BE185D',
      mossMid: '#EC4899',
      mossLight: '#F9A8D4',
      barkOutline: '#140D26',
      barkDark: '#352659',
      barkMid: '#543D8A',
      barkLight: '#7A5CC2',
      heartDark: '#DB2777',
      heartLight: '#FDE047',
      fungusCap: '#F472B6',
      fungusSpot: '#FEF08A',
    };
  }

  if (zoneName === 'Trono do Infinito') {
    return {
      grassA: '#1A112E',
      grassB: '#23163D',
      grassTuftDark: '#0F081C',
      grassTuftLight: '#4C2E7A',
      dirtDark: '#2E1B4A',
      dirtLight: '#45286E',
      flowerA: '#FDE047',
      flowerB: '#E879F9',
      flowerC: '#38BDF8',
      deepFloor: '#070412',
      forestShade: 'rgba(10, 4, 24, 0.56)',
      foliageOutline: '#0A051A',
      foliageDeep: '#24104A',
      foliageDark: '#401D7D',
      foliageMid: '#6930B8',
      foliageLight: '#9E54E8',
      foliageHighlight: '#FDE047',
      pineDark: '#2E1454',
      pineMid: '#50238C',
      pineLight: '#803ED1',
      canopyAccent: '#FDE047',
      rockOutline: '#0B0617',
      rockDark: '#2D1C4D',
      rockMid: '#4A2F7A',
      rockLight: '#764FB8',
      rockSpec: '#FEF08A',
      mossDark: '#A21CAF',
      mossMid: '#E879F9',
      mossLight: '#FEF08A',
      barkOutline: '#0E071A',
      barkDark: '#2E194D',
      barkMid: '#4D2B7D',
      barkLight: '#7745B8',
      heartDark: '#CA8A04',
      heartLight: '#FEF08A',
      fungusCap: '#E879F9',
      fungusSpot: '#FDE047',
    };
  }

  // Default: Bosque Nebuloso — sunlit emerald meadow clearing inside a lush GBA forest
  return {
    grassA: '#224A30',
    grassB: '#275336',
    grassTuftDark: '#183823',
    grassTuftLight: '#3C7E4D',
    dirtDark: '#4D3F2A',
    dirtLight: '#69563B',
    flowerA: '#FEF08A',
    flowerB: '#F8FAFC',
    flowerC: '#93C5FD',
    deepFloor: '#091810',
    forestShade: 'rgba(6, 18, 11, 0.44)',
    foliageOutline: '#06140C',
    foliageDeep: '#0D2918',
    foliageDark: '#154024',
    foliageMid: '#216136',
    foliageLight: '#348C4D',
    foliageHighlight: '#65C472',
    pineDark: '#103421',
    pineMid: '#195033',
    pineLight: '#2A784C',
    canopyAccent: '#FDE047',
    rockOutline: '#0B1414',
    rockDark: '#344747',
    rockMid: '#556F6D',
    rockLight: '#82A09B',
    rockSpec: '#C2D8D2',
    mossDark: '#14532D',
    mossMid: '#228B4E',
    mossLight: '#4ADE80',
    barkOutline: '#1A0F0A',
    barkDark: '#46281A',
    barkMid: '#6C4029',
    barkLight: '#915A3C',
    heartDark: '#A8744A',
    heartLight: '#DFB68B',
    fungusCap: '#EF4444',
    fungusSpot: '#FEF3C7',
  };
}

function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function tileHash(c: number, r: number): number {
  let h = (Math.imul(c, 374761393) ^ Math.imul(r, 668265263)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

function closestPointOnSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): { qx: number; qy: number; t: number } {
  const abx = bx - ax;
  const aby = by - ay;
  const abLenSq = abx * abx + aby * aby;
  if (abLenSq <= 0.0001) {
    return { qx: ax, qy: ay, t: 0 };
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / abLenSq));
  return {
    qx: ax + abx * t,
    qy: ay + aby * t,
    t,
  };
}

function distancePointToObstacleSurface(px: number, py: number, obs: MapObstacle): number {
  if (
    obs.kind === 'fallen_tree' &&
    obs.ax !== undefined &&
    obs.ay !== undefined &&
    obs.bx !== undefined &&
    obs.by !== undefined
  ) {
    const { qx, qy } = closestPointOnSegment(px, py, obs.ax, obs.ay, obs.bx, obs.by);
    return Math.hypot(px - qx, py - qy) - obs.radius;
  }
  return Math.hypot(px - obs.x, py - obs.y) - obs.radius;
}

function obstacleSurfaceGap(a: MapObstacle, b: MapObstacle): number {
  const ptsA: Array<[number, number]> =
    a.kind === 'fallen_tree' &&
    a.ax !== undefined &&
    a.ay !== undefined &&
    a.bx !== undefined &&
    a.by !== undefined
      ? [
          [a.ax, a.ay],
          [a.x, a.y],
          [a.bx, a.by],
        ]
      : [[a.x, a.y]];

  let minGap = Infinity;
  for (const [px, py] of ptsA) {
    const g = distancePointToObstacleSurface(px, py, b) - a.radius;
    if (g < minGap) minGap = g;
  }

  if (
    b.kind === 'fallen_tree' &&
    b.ax !== undefined &&
    b.ay !== undefined &&
    b.bx !== undefined &&
    b.by !== undefined
  ) {
    for (const [px, py] of [
      [b.ax, b.ay],
      [b.x, b.y],
      [b.bx, b.by],
    ] as Array<[number, number]>) {
      const g = distancePointToObstacleSurface(px, py, a) - b.radius;
      if (g < minGap) minGap = g;
    }
  }
  return minGap;
}

/**
 * Generates rocks, fallen trees, and standing trees across the forest clearing plain.
 * Guarantees an open central meadow around (0,0), wide lanes along the dense forest border,
 * and generous clearance (>= 116px) so neither the player nor large bosses ever get wedged.
 */
export function generateMapObstacles(worldHalf: number, seed?: number): MapObstacle[] {
  const rng = createRng(seed ?? Math.floor(Math.random() * 0xffffffff));
  const obstacles: MapObstacle[] = [];
  let nextId = 1;

  const centerSafeRadius = 195;
  const edgeMargin = 122;
  const minClearance = 116;
  const usableHalf = worldHalf - edgeMargin;

  const rockVariants: RockVariant[] = ['boulder', 'mossy_cluster', 'crag'];
  const fallenVariants: FallenTreeVariant[] = ['mossy_oak', 'hollow_log', 'branchy_trunk'];
  const standingVariants: StandingTreeVariant[] = ['oak', 'pine', 'ancient_oak'];

  const canPlace = (candidate: MapObstacle): boolean => {
    const centerDist = distancePointToObstacleSurface(0, 0, candidate);
    if (centerDist < centerSafeRadius) return false;

    const borderPad = candidate.kind === 'standing_tree' ? 92 : 76;
    if (
      Math.abs(candidate.x) + candidate.cullRadius > worldHalf - borderPad + 30 ||
      Math.abs(candidate.y) + candidate.cullRadius > worldHalf - borderPad + 30
    ) {
      return false;
    }

    for (const other of obstacles) {
      if (obstacleSurfaceGap(candidate, other) < minClearance) {
        return false;
      }
    }
    return true;
  };

  // 1) Guarantee scenic first-screen clearing props (standing trees, fallen logs, and rocks)
  //    framing the central meadow on both Title Screen and Wave 1.
  const nearRingSpecs: Array<{ kind: MapObstacleKind; baseAngle: number; distMin: number; distMax: number }> = [
    { kind: 'standing_tree', baseAngle: -2.42, distMin: 265, distMax: 340 },
    { kind: 'fallen_tree', baseAngle: -0.78, distMin: 245, distMax: 335 },
    { kind: 'rock', baseAngle: 0.68, distMin: 235, distMax: 315 },
    { kind: 'standing_tree', baseAngle: 2.38, distMin: 270, distMax: 350 },
    { kind: 'fallen_tree', baseAngle: 1.52, distMin: 280, distMax: 360 },
    { kind: 'rock', baseAngle: -1.62, distMin: 260, distMax: 345 },
  ];

  for (const spec of nearRingSpecs) {
    for (let attempt = 0; attempt < 28; attempt++) {
      const a = spec.baseAngle + (rng() - 0.5) * 0.42;
      const d = spec.distMin + rng() * (spec.distMax - spec.distMin);
      const candidate = buildCandidate(
        nextId,
        spec.kind,
        Math.cos(a) * d,
        Math.sin(a) * d,
        rng,
        rockVariants,
        fallenVariants,
        standingVariants
      );
      if (canPlace(candidate)) {
        obstacles.push(candidate);
        nextId++;
        break;
      }
    }
  }

  // 2) Distribute standing trees across the plain (favoring mid-to-outer clearing so it feels like a plain inside a forest)
  const targetStandingTrees = 15;
  let attempts = 0;
  while (
    obstacles.filter((o) => o.kind === 'standing_tree').length < targetStandingTrees &&
    attempts < 360
  ) {
    attempts++;
    // Push slightly toward mid/outer plain using sqrt bias
    const angle = rng() * Math.PI * 2;
    const dist = 340 + Math.pow(rng(), 0.65) * (usableHalf * 1.15 - 340);
    const cx = Math.max(-usableHalf, Math.min(usableHalf, Math.cos(angle) * dist));
    const cy = Math.max(-usableHalf, Math.min(usableHalf, Math.sin(angle) * dist));
    const candidate = buildCandidate(
      nextId,
      'standing_tree',
      cx,
      cy,
      rng,
      rockVariants,
      fallenVariants,
      standingVariants
    );
    if (canPlace(candidate)) {
      obstacles.push(candidate);
      nextId++;
    }
  }

  // 3) Distribute fallen trees across the plain (~10 total)
  const targetFallenTrees = 10;
  attempts = 0;
  while (
    obstacles.filter((o) => o.kind === 'fallen_tree').length < targetFallenTrees &&
    attempts < 320
  ) {
    attempts++;
    const cx = (rng() * 2 - 1) * usableHalf;
    const cy = (rng() * 2 - 1) * usableHalf;
    const candidate = buildCandidate(
      nextId,
      'fallen_tree',
      cx,
      cy,
      rng,
      rockVariants,
      fallenVariants,
      standingVariants
    );
    if (canPlace(candidate)) {
      obstacles.push(candidate);
      nextId++;
    }
  }

  // 4) Distribute boulders & mossy stone clusters (~14 total)
  const targetRocks = 14;
  attempts = 0;
  while (
    obstacles.filter((o) => o.kind === 'rock').length < targetRocks &&
    attempts < 360
  ) {
    attempts++;
    const cx = (rng() * 2 - 1) * usableHalf;
    const cy = (rng() * 2 - 1) * usableHalf;
    const candidate = buildCandidate(
      nextId,
      'rock',
      cx,
      cy,
      rng,
      rockVariants,
      fallenVariants,
      standingVariants
    );
    if (canPlace(candidate)) {
      obstacles.push(candidate);
      nextId++;
    }
  }

  return obstacles;
}

function buildCandidate(
  id: number,
  kind: MapObstacleKind,
  x: number,
  y: number,
  rng: () => number,
  rockVariants: RockVariant[],
  fallenVariants: FallenTreeVariant[],
  standingVariants: StandingTreeVariant[]
): MapObstacle {
  const flip: 1 | -1 = rng() < 0.5 ? 1 : -1;
  const seed = Math.floor(rng() * 100000);

  if (kind === 'rock') {
    const rockVariant = rockVariants[Math.floor(rng() * rockVariants.length)];
    const radius =
      rockVariant === 'mossy_cluster'
        ? 26 + rng() * 6
        : rockVariant === 'crag'
          ? 23 + rng() * 6
          : 21 + rng() * 7;
    return {
      id,
      kind: 'rock',
      x,
      y,
      radius,
      cullRadius: radius + 24,
      sortY: y + radius * 0.25,
      rockVariant,
      flip,
      seed,
    };
  }

  if (kind === 'standing_tree') {
    const standingVariant =
      standingVariants[Math.floor(rng() * standingVariants.length)];
    const radius = standingVariant === 'ancient_oak' ? 20 : standingVariant === 'pine' ? 16 : 18;
    const canopyRadius =
      standingVariant === 'ancient_oak'
        ? 44 + rng() * 6
        : standingVariant === 'pine'
          ? 34 + rng() * 5
          : 38 + rng() * 6;
    return {
      id,
      kind: 'standing_tree',
      x,
      y,
      radius,
      cullRadius: canopyRadius + 46,
      sortY: y + radius * 0.35,
      standingVariant,
      canopyRadius,
      flip,
      seed,
    };
  }

  // Fallen tree: gentle natural angle (-26° to +26°) for crisp 3/4 GBA perspective
  const fallenVariant = fallenVariants[Math.floor(rng() * fallenVariants.length)];
  const angle = (rng() - 0.5) * 0.88;
  const halfLength = 42 + rng() * 17;
  const radius = 15 + rng() * 3;
  const dx = Math.cos(angle) * halfLength;
  const dy = Math.sin(angle) * halfLength;

  return {
    id,
    kind: 'fallen_tree',
    x,
    y,
    radius,
    cullRadius: halfLength + radius + 24,
    sortY: y + radius * 0.35,
    fallenVariant,
    ax: x - dx,
    ay: y - dy,
    bx: x + dx,
    by: y + dy,
    angle,
    halfLength,
    flip,
    seed,
  };
}

export interface ObstacleCollisionResult {
  x: number;
  y: number;
  collided: boolean;
  normalX: number;
  normalY: number;
  hitObstacle: MapObstacle | null;
}

const OBSTACLE_GRID_CELL = 160;

interface ObstacleSpatialGrid {
  cells: Map<number, number[]>;
  length: number;
  idSum: number;
  stamps: Uint32Array;
  stampCounter: number;
}

const obstacleGridCache = new WeakMap<MapObstacle[], ObstacleSpatialGrid>();

function hashObstacleCell(cx: number, cy: number): number {
  return ((cx + 2048) << 12) | ((cy + 2048) & 0xfff);
}

function getObstacleSpatialGrid(obstacles: MapObstacle[]): ObstacleSpatialGrid {
  const len = obstacles.length;
  let idSum = 0;
  for (let i = 0; i < len; i++) {
    idSum += obstacles[i].id;
  }
  let grid = obstacleGridCache.get(obstacles);
  if (grid && grid.length === len && grid.idSum === idSum) {
    return grid;
  }
  const cells = new Map<number, number[]>();
  for (let i = 0; i < len; i++) {
    const obs = obstacles[i];
    const r = obs.cullRadius + 4;
    const minCx = Math.floor((obs.x - r) / OBSTACLE_GRID_CELL);
    const maxCx = Math.floor((obs.x + r) / OBSTACLE_GRID_CELL);
    const minCy = Math.floor((obs.y - r) / OBSTACLE_GRID_CELL);
    const maxCy = Math.floor((obs.y + r) / OBSTACLE_GRID_CELL);
    for (let cy = minCy; cy <= maxCy; cy++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        const key = hashObstacleCell(cx, cy);
        let bucket = cells.get(key);
        if (!bucket) {
          bucket = [];
          cells.set(key, bucket);
        }
        bucket.push(i);
      }
    }
  }
  grid = {
    cells,
    length: len,
    idSum,
    stamps: new Uint32Array(Math.max(1, len)),
    stampCounter: 0,
  };
  obstacleGridCache.set(obstacles, grid);
  return grid;
}

/**
 * Resolves a moving circle entity against rocks, standing tree trunks, and fallen tree capsules.
 * Uses a cached spatial hash grid for O(1) average lookup in Dungeon mode.
 */
export function resolveCircleAgainstObstacles(
  x: number,
  y: number,
  entityRadius: number,
  obstacles: MapObstacle[]
): ObstacleCollisionResult {
  let rx = x;
  let ry = y;
  let collided = false;
  let normalX = 0;
  let normalY = 0;
  let hitObstacle: MapObstacle | null = null;

  const count = obstacles.length;
  if (count === 0) {
    return { x: rx, y: ry, collided, normalX, normalY, hitObstacle };
  }

  // Use spatial grid when obstacle count makes broadphase profitable
  if (count >= 12) {
    const grid = getObstacleSpatialGrid(obstacles);
    const stamp = ++grid.stampCounter;
    if (stamp >= 0xfffffffe) {
      grid.stamps.fill(0);
      grid.stampCounter = 1;
    }
    const curStamp = grid.stampCounter;
    const minCx = Math.floor((rx - entityRadius) / OBSTACLE_GRID_CELL);
    const maxCx = Math.floor((rx + entityRadius) / OBSTACLE_GRID_CELL);
    const minCy = Math.floor((ry - entityRadius) / OBSTACLE_GRID_CELL);
    const maxCy = Math.floor((ry + entityRadius) / OBSTACLE_GRID_CELL);

    for (let cy = minCy; cy <= maxCy; cy++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        const bucket = grid.cells.get(hashObstacleCell(cx, cy));
        if (!bucket) continue;
        for (let b = 0; b < bucket.length; b++) {
          const obsIdx = bucket[b];
          if (grid.stamps[obsIdx] === curStamp) continue;
          grid.stamps[obsIdx] = curStamp;

          const obs: MapObstacle = obstacles[obsIdx];
          const broad = obs.cullRadius + entityRadius;
          if (Math.abs(rx - obs.x) > broad || Math.abs(ry - obs.y) > broad) {
            continue;
          }

          let qx = obs.x;
          let qy = obs.y;
          if (
            obs.kind === 'fallen_tree' &&
            obs.ax !== undefined &&
            obs.ay !== undefined &&
            obs.bx !== undefined &&
            obs.by !== undefined
          ) {
            const closest = closestPointOnSegment(rx, ry, obs.ax, obs.ay, obs.bx, obs.by);
            qx = closest.qx;
            qy = closest.qy;
          }

          const dx = rx - qx;
          const dy = ry - qy;
          const minDist = obs.radius + entityRadius;
          const distSq = dx * dx + dy * dy;

          if (distSq < minDist * minDist) {
            const dist = Math.sqrt(distSq);
            let nx = 0;
            let ny = 1;
            if (dist > 0.0001) {
              nx = dx / dist;
              ny = dy / dist;
            } else if (obs.kind === 'fallen_tree' && obs.angle !== undefined) {
              nx = -Math.sin(obs.angle);
              ny = Math.cos(obs.angle);
            }

            const overlap = minDist - dist;
            rx += nx * overlap;
            ry += ny * overlap;
            collided = true;
            normalX = nx;
            normalY = ny;
            hitObstacle = obs;
          }
        }
      }
    }

    return { x: rx, y: ry, collided, normalX, normalY, hitObstacle };
  }

  for (let i = 0; i < count; i++) {
    const obs = obstacles[i];
    const broad = obs.cullRadius + entityRadius;
    if (Math.abs(rx - obs.x) > broad || Math.abs(ry - obs.y) > broad) {
      continue;
    }

    let qx = obs.x;
    let qy = obs.y;
    if (
      obs.kind === 'fallen_tree' &&
      obs.ax !== undefined &&
      obs.ay !== undefined &&
      obs.bx !== undefined &&
      obs.by !== undefined
    ) {
      const closest = closestPointOnSegment(rx, ry, obs.ax, obs.ay, obs.bx, obs.by);
      qx = closest.qx;
      qy = closest.qy;
    }

    const dx = rx - qx;
    const dy = ry - qy;
    const minDist = obs.radius + entityRadius;
    const distSq = dx * dx + dy * dy;

    if (distSq < minDist * minDist) {
      const dist = Math.sqrt(distSq);
      let nx = 0;
      let ny = 1;
      if (dist > 0.0001) {
        nx = dx / dist;
        ny = dy / dist;
      } else if (obs.kind === 'fallen_tree' && obs.angle !== undefined) {
        nx = -Math.sin(obs.angle);
        ny = Math.cos(obs.angle);
      }

      const overlap = minDist - dist;
      rx += nx * overlap;
      ry += ny * overlap;
      collided = true;
      normalX = nx;
      normalY = ny;
      hitObstacle = obs;
    }
  }

  return { x: rx, y: ry, collided, normalX, normalY, hitObstacle };
}

/**
 * Checks whether a circle (projectile or spawn point) hits any rock, fallen tree, or standing tree trunk.
 */
export function findObstacleHitByCircle(
  x: number,
  y: number,
  radius: number,
  obstacles: MapObstacle[],
  forgivingInset = 0
): MapObstacle | null {
  const count = obstacles.length;
  if (count === 0) return null;

  if (count >= 12) {
    const grid = getObstacleSpatialGrid(obstacles);
    const minCx = Math.floor((x - radius) / OBSTACLE_GRID_CELL);
    const maxCx = Math.floor((x + radius) / OBSTACLE_GRID_CELL);
    const minCy = Math.floor((y - radius) / OBSTACLE_GRID_CELL);
    const maxCy = Math.floor((y + radius) / OBSTACLE_GRID_CELL);

    for (let cy = minCy; cy <= maxCy; cy++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        const bucket = grid.cells.get(hashObstacleCell(cx, cy));
        if (!bucket) continue;
        for (let b = 0; b < bucket.length; b++) {
          const obs: MapObstacle = obstacles[bucket[b]];
          const broad = obs.cullRadius + radius;
          if (Math.abs(x - obs.x) > broad || Math.abs(y - obs.y) > broad) {
            continue;
          }

          let qx = obs.x;
          let qy = obs.y;
          if (
            obs.kind === 'fallen_tree' &&
            obs.ax !== undefined &&
            obs.ay !== undefined &&
            obs.bx !== undefined &&
            obs.by !== undefined
          ) {
            const closest = closestPointOnSegment(x, y, obs.ax, obs.ay, obs.bx, obs.by);
            qx = closest.qx;
            qy = closest.qy;
          }

          const effR = Math.max(4, obs.radius - forgivingInset) + radius;
          const dx = x - qx;
          const dy = y - qy;
          if (dx * dx + dy * dy < effR * effR) {
            return obs;
          }
        }
      }
    }
    return null;
  }

  for (let i = 0; i < count; i++) {
    const obs = obstacles[i];
    const broad = obs.cullRadius + radius;
    if (Math.abs(x - obs.x) > broad || Math.abs(y - obs.y) > broad) {
      continue;
    }

    let qx = obs.x;
    let qy = obs.y;
    if (
      obs.kind === 'fallen_tree' &&
      obs.ax !== undefined &&
      obs.ay !== undefined &&
      obs.bx !== undefined &&
      obs.by !== undefined
    ) {
      const closest = closestPointOnSegment(x, y, obs.ax, obs.ay, obs.bx, obs.by);
      qx = closest.qx;
      qy = closest.qy;
    }

    const effR = Math.max(4, obs.radius - forgivingInset) + radius;
    const dx = x - qx;
    const dy = y - qy;
    if (dx * dx + dy * dy < effR * effR) {
      return obs;
    }
  }
  return null;
}

// ==================== FOREST CLEARING PLAIN FLOOR ====================

/**
 * Samples a smooth sinusoidal breeze traveling left-to-right (+X) in sync with
 * the drifting forest mist. Returns a value roughly in [-0.75, +1.35] so trees
 * and grass swing smoothly with a subtle eastward windward lean.
 */
function sampleMistWind(
  worldX: number,
  worldY: number,
  ambientTime: number,
  seed: number,
  reducedMotion: boolean
): number {
  if (reducedMotion) return 0;
  const travelWave = Math.sin(
    ambientTime * 1.45 - worldX * 0.0048 - worldY * 0.002 + (seed % 17) * 0.19
  );
  const gustSwell = 0.28 + 0.34 * Math.sin(ambientTime * 0.58 - worldX * 0.0024);
  return travelWave * (0.82 + gustSwell * 0.45) + gustSwell * 0.42;
}

function drawSwayingGrassTuft(
  ctx: CanvasRenderingContext2D,
  gx: number,
  gy: number,
  wind: number,
  pal: ForestZonePalette,
  tall: boolean
): void {
  const lean = wind * (tall ? 3.8 : 2.7);
  const drop = Math.min(1.6, Math.abs(lean) * 0.22);

  // Grounded tuft root base
  ctx.fillStyle = pal.grassTuftDark;
  ctx.fillRect(gx - (tall ? 4 : 3), gy + 1, tall ? 9 : 6, 2);

  ctx.lineCap = 'square';
  ctx.strokeStyle = pal.grassTuftLight;
  ctx.lineWidth = 1.9;

  if (tall) {
    ctx.beginPath();
    ctx.moveTo(gx - 3, gy + 1);
    ctx.lineTo(gx - 4.2 + lean * 0.88, gy - 5 + drop);
    ctx.moveTo(gx, gy + 1);
    ctx.lineTo(gx + lean * 1.12, gy - 7.5 + drop);
    ctx.moveTo(gx + 3, gy + 1);
    ctx.lineTo(gx + 4 + lean * 0.92, gy - 5 + drop);
    ctx.stroke();

    ctx.fillStyle = pal.foliageHighlight;
    ctx.fillRect(Math.round(gx + lean * 1.05 - 0.5), Math.round(gy - 7.8 + drop), 1.6, 1.6);
  } else {
    ctx.beginPath();
    ctx.moveTo(gx - 1.5, gy + 1);
    ctx.lineTo(gx - 2.4 + lean * 0.85, gy - 4.2 + drop);
    ctx.moveTo(gx + 1.5, gy + 1);
    ctx.lineTo(gx + 2.2 + lean, gy - 5.4 + drop);
    ctx.stroke();
  }
}

// Reusable scratch buffers for batched floor rendering (zero per-frame allocations)
const floorTuftBufX: number[] = [];
const floorTuftBufY: number[] = [];
const floorTuftBufLean: number[] = [];
const floorTuftBufTall: number[] = [];
const floorFlowerBufX: number[] = [];
const floorFlowerBufY: number[] = [];
const floorFlowerBufSway: number[] = [];
const floorFlowerBufCol: number[] = [];
const floorFlowerBufHash: number[] = [];

export function drawForestPlainFloor(
  ctx: CanvasRenderingContext2D,
  worldHalf: number,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  zoneName: string,
  ambientTime: number,
  reducedMotion = false
): void {
  const pal = getForestZonePalette(zoneName);
  const tileSize = 48;

  // Deep forest floor outside the clearing plain
  const leftEdge = camX - viewW * 0.5 - 60;
  const topEdge = camY - viewH * 0.5 - 60;
  ctx.fillStyle = pal.deepFloor;
  ctx.fillRect(leftEdge, topEdge, viewW + 120, viewH + 120);

  // Base meadow grass covering the playable clearing plain
  const plainX = Math.max(-worldHalf - 28, leftEdge);
  const plainY = Math.max(-worldHalf - 28, topEdge);
  const plainR = Math.min(worldHalf + 28, camX + viewW * 0.5 + 60);
  const plainB = Math.min(worldHalf + 28, camY + viewH * 0.5 + 60);
  if (plainR > plainX && plainB > plainY) {
    ctx.fillStyle = pal.grassA;
    ctx.fillRect(plainX, plainY, plainR - plainX, plainB - plainY);
  }

  const maxTileIdx = Math.ceil(worldHalf / tileSize) + 1;
  const startCol = Math.max(-maxTileIdx, Math.floor((camX - viewW * 0.5) / tileSize) - 1);
  const endCol = Math.min(maxTileIdx, Math.ceil((camX + viewW * 0.5) / tileSize) + 1);
  const startRow = Math.max(-maxTileIdx, Math.floor((camY - viewH * 0.5) / tileSize) - 1);
  const endRow = Math.min(maxTileIdx, Math.ceil((camY + viewH * 0.5) / tileSize) + 1);
  const limitHalf = worldHalf + 24;

  // Pass 1: Batched meadow grassB tiles (single fillStyle state!)
  ctx.fillStyle = pal.grassB;
  floorTuftBufX.length = 0;
  floorTuftBufY.length = 0;
  floorTuftBufLean.length = 0;
  floorTuftBufTall.length = 0;
  floorFlowerBufX.length = 0;
  floorFlowerBufY.length = 0;
  floorFlowerBufSway.length = 0;
  floorFlowerBufCol.length = 0;
  floorFlowerBufHash.length = 0;

  for (let r = startRow; r <= endRow; r++) {
    const ty = r * tileSize;
    if (Math.abs(ty + 24) > limitHalf) continue;
    for (let c = startCol; c <= endCol; c++) {
      const tx = c * tileSize;
      if (Math.abs(tx + 24) > limitHalf) continue;

      const h = tileHash(c, r);
      if (((c + r) & 1) === 0 || (h & 3) === 0) {
        ctx.fillRect(tx, ty, tileSize, tileSize);
      }

      const mod = h % 37;
      if (
        mod === 3 ||
        mod === 11 ||
        mod === 19 ||
        mod === 26 ||
        mod === 31 ||
        mod === 35
      ) {
        const gx = tx + 8 + ((h >>> 5) % 28);
        const gy = ty + 12 + ((h >>> 9) % 24);
        floorTuftBufX.push(gx);
        floorTuftBufY.push(gy);
        floorTuftBufLean.push(sampleMistWind(gx, gy, ambientTime, h, reducedMotion) * 3.8);
        floorTuftBufTall.push(1);
      } else if (mod === 5 || mod === 16 || mod === 24 || mod === 33) {
        const gx = tx + 10 + ((h >>> 4) % 26);
        const gy = ty + 12 + ((h >>> 8) % 24);
        floorTuftBufX.push(gx);
        floorTuftBufY.push(gy);
        floorTuftBufLean.push(sampleMistWind(gx, gy, ambientTime, h, reducedMotion) * 2.7);
        floorTuftBufTall.push(0);
      } else if (mod === 6 || mod === 13 || mod === 22) {
        const fx = tx + 10 + ((h >>> 6) % 24);
        const fy = ty + 10 + ((h >>> 10) % 24);
        floorFlowerBufX.push(fx);
        floorFlowerBufY.push(fy);
        floorFlowerBufSway.push(sampleMistWind(fx, fy, ambientTime, h, reducedMotion) * 2.4);
        floorFlowerBufCol.push(h & 3);
        floorFlowerBufHash.push(h);
      }
    }
  }

  // Pass 2: Dirt clearing patches & moss speckles (~10% of tiles)
  for (let r = startRow; r <= endRow; r++) {
    const ty = r * tileSize;
    if (Math.abs(ty + 24) > limitHalf) continue;
    for (let c = startCol; c <= endCol; c++) {
      const tx = c * tileSize;
      if (Math.abs(tx + 24) > limitHalf) continue;
      const h = tileHash(c, r);
      const mod = h % 37;
      if (mod === 1 || mod === 14) {
        const ox = tx + 10 + ((h >>> 4) % 14);
        const oy = ty + 10 + ((h >>> 8) % 14);
        ctx.fillStyle = pal.dirtDark;
        ctx.fillRect(ox - 10, oy - 4, 24, 12);
        ctx.fillRect(ox - 6, oy - 7, 16, 18);
        ctx.fillStyle = pal.dirtLight;
        ctx.fillRect(ox - 7, oy - 3, 18, 8);
        ctx.fillRect(ox - 4, oy - 5, 12, 12);
        ctx.fillStyle = pal.rockMid;
        ctx.fillRect(ox + 4, oy + 1, 3, 2);
      } else if (mod === 9 || mod === 29) {
        const mx = tx + 6 + ((h >>> 7) % 30);
        const my = ty + 6 + ((h >>> 11) % 30);
        ctx.fillStyle = pal.grassTuftDark;
        ctx.fillRect(mx, my, 4, 3);
        ctx.fillRect(mx + 6, my + 4, 3, 3);
        ctx.fillStyle = pal.grassTuftLight;
        ctx.fillRect(mx + 1, my - 0.5, 2, 2);
      }
    }
  }

  // Pass 3: Batched swaying grass tufts (single stroke call for ALL tufts on screen!)
  const tuftCount = floorTuftBufX.length;
  if (tuftCount > 0) {
    ctx.fillStyle = pal.grassTuftDark;
    for (let i = 0; i < tuftCount; i++) {
      const gx = floorTuftBufX[i];
      const gy = floorTuftBufY[i];
      const tall = floorTuftBufTall[i] === 1;
      ctx.fillRect(gx - (tall ? 4 : 3), gy + 1, tall ? 9 : 6, 2);
    }

    ctx.lineCap = 'square';
    ctx.strokeStyle = pal.grassTuftLight;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    for (let i = 0; i < tuftCount; i++) {
      const gx = floorTuftBufX[i];
      const gy = floorTuftBufY[i];
      const lean = floorTuftBufLean[i];
      const drop = Math.min(1.6, Math.abs(lean) * 0.22);
      if (floorTuftBufTall[i] === 1) {
        ctx.moveTo(gx - 3, gy + 1);
        ctx.lineTo(gx - 4.2 + lean * 0.88, gy - 5 + drop);
        ctx.moveTo(gx, gy + 1);
        ctx.lineTo(gx + lean * 1.12, gy - 7.5 + drop);
        ctx.moveTo(gx + 3, gy + 1);
        ctx.lineTo(gx + 4 + lean * 0.92, gy - 5 + drop);
      } else {
        ctx.moveTo(gx - 1.5, gy + 1);
        ctx.lineTo(gx - 2.4 + lean * 0.85, gy - 4.2 + drop);
        ctx.moveTo(gx + 1.5, gy + 1);
        ctx.lineTo(gx + 2.2 + lean, gy - 5.4 + drop);
      }
    }
    ctx.stroke();

    ctx.fillStyle = pal.foliageHighlight;
    for (let i = 0; i < tuftCount; i++) {
      if (floorTuftBufTall[i] === 1) {
        const lean = floorTuftBufLean[i];
        const drop = Math.min(1.6, Math.abs(lean) * 0.22);
        ctx.fillRect(
          Math.round(floorTuftBufX[i] + lean * 1.05 - 0.5),
          Math.round(floorTuftBufY[i] - 7.8 + drop),
          1.6,
          1.6
        );
      }
    }
  }

  // Pass 4: Batched swaying ambient pixel flowers & wild Pokémon berry props
  const flowerCount = floorFlowerBufX.length;
  if (flowerCount > 0) {
    const sampleFlower = pickAmbientFlowerForZone(zoneName, 0);
    if (sampleFlower) {
      const prevSmooth = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = false;
      for (let i = 0; i < flowerCount; i++) {
        const fx = floorFlowerBufX[i];
        const fy = floorFlowerBufY[i];
        const sway = floorFlowerBufSway[i];
        const fh = floorFlowerBufHash[i];
        const isWildBerry = (fh % 5) === 0;
        const sprite = isWildBerry
          ? pickAmbientBerryForZone(zoneName, fh >>> 3)
          : pickAmbientFlowerForZone(zoneName, fh >>> 2);
        if (!sprite) continue;

        const size = isWildBerry ? 15 + (fh % 4) : 20 + (fh % 6);
        // Subtle ground contact shadow
        ctx.fillStyle = 'rgba(7, 20, 12, 0.28)';
        ctx.beginPath();
        ctx.ellipse(fx, fy + 4, size * 0.34, size * 0.14, 0, 0, Math.PI * 2);
        ctx.fill();

        const drawX = Math.round(fx - size * 0.5 + sway * (isWildBerry ? 0.2 : 0.65));
        const drawY = Math.round(fy - size + 6);
        ctx.drawImage(sprite.canvas, drawX, drawY, size, size);
      }
      ctx.imageSmoothingEnabled = prevSmooth;
    } else {
      ctx.fillStyle = pal.grassTuftDark;
      for (let i = 0; i < flowerCount; i++) {
        const fx = floorFlowerBufX[i];
        const fy = floorFlowerBufY[i];
        ctx.fillRect(fx - 1, fy + 2, 3, 2);
        ctx.fillRect(fx + 6, fy + 5, 3, 2);
      }

      ctx.strokeStyle = pal.grassTuftLight;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = 0; i < flowerCount; i++) {
        const fx = floorFlowerBufX[i];
        const fy = floorFlowerBufY[i];
        const sway = floorFlowerBufSway[i];
        ctx.moveTo(fx, fy + 3);
        ctx.lineTo(fx + sway, fy);
        ctx.moveTo(fx + 7, fy + 6);
        ctx.lineTo(fx + 7 + sway * 0.9, fy + 3);
      }
      ctx.stroke();

      for (let i = 0; i < flowerCount; i++) {
        const fx = floorFlowerBufX[i];
        const fy = floorFlowerBufY[i];
        const sway = floorFlowerBufSway[i];
        const cIdx = floorFlowerBufCol[i];
        ctx.fillStyle = cIdx === 0 ? pal.flowerA : cIdx === 1 ? pal.flowerB : pal.flowerC;
        ctx.fillRect(fx - 2 + sway, fy - 1.5, 4, 3);
        ctx.fillRect(fx + 5 + sway * 0.9, fy + 1.5, 3, 3);
      }
      ctx.fillStyle = '#F59E0B';
      for (let i = 0; i < flowerCount; i++) {
        ctx.fillRect(floorFlowerBufX[i] - 1 + floorFlowerBufSway[i], floorFlowerBufY[i] - 0.5, 2, 1.2);
      }
    }
  }

  // Biome-specific environmental landmarks for the 5 Story Mode maps
  drawStoryBiomeLandmarks(ctx, zoneName, ambientTime, reducedMotion);

  // Soft forest-edge shadow band cast by the towering dense border trees onto the plain
  const shadeW = 54;
  ctx.fillStyle = pal.forestShade;
  ctx.fillRect(-worldHalf, -worldHalf, worldHalf * 2, shadeW);
  ctx.fillRect(-worldHalf, worldHalf - shadeW, worldHalf * 2, shadeW);
  ctx.fillRect(-worldHalf, -worldHalf + shadeW, shadeW, worldHalf * 2 - shadeW * 2);
  ctx.fillRect(worldHalf - shadeW, -worldHalf + shadeW, shadeW, worldHalf * 2 - shadeW * 2);
}

function drawStoryBiomeLandmarks(
  ctx: CanvasRenderingContext2D,
  zoneName: string,
  ambientTime: number,
  reducedMotion: boolean
): void {
  const pulse = reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(ambientTime * 2.2);

  if (zoneName === 'Trilha Dourada') {
    // Winding warm golden trail from southwest spawn (-340, 290) to the Pokéball shrine (350, -280)
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-420, 340);
    ctx.quadraticCurveTo(-80, 180, 60, 20);
    ctx.quadraticCurveTo(180, -110, 350, -280);
    ctx.strokeStyle = 'rgba(146, 94, 42, 0.55)';
    ctx.lineWidth = 88;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(217, 161, 91, 0.72)';
    ctx.lineWidth = 66;
    ctx.stroke();

    // Ancient stone shrine circle where the Lost Pokéball rests
    ctx.beginPath();
    ctx.arc(350, -280, 92, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(232, 185, 118, 0.52)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.5)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Northern portal stone dais
    ctx.beginPath();
    ctx.arc(0, -460, 64, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(180, 130, 74, 0.45)';
    ctx.fill();
    ctx.restore();
    return;
  }

  if (zoneName === 'Costa Coralina') {
    // Sunlit turquoise tidepools & shallow coastal lagoons
    ctx.save();
    for (let i = 0; i < STORY_BEACH_POOLS.length; i++) {
      const p = STORY_BEACH_POOLS[i];
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot ?? 0);
      ctx.fillStyle = 'rgba(14, 116, 144, 0.52)';
      ctx.beginPath();
      ctx.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(34, 211, 238, 0.48)';
      ctx.beginPath();
      ctx.ellipse(0, 0, p.rx * 0.82, p.ry * 0.82, 0, 0, Math.PI * 2);
      ctx.fill();
      // Animated tidepool foam ring
      const ripple = 0.88 + (reducedMotion ? 0 : Math.sin(ambientTime * 2 + i * 1.4) * 0.04);
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.62)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.rx * ripple, p.ry * ripple, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  if (zoneName === 'Cratera Vulcânica') {
    // Glowing molten magma veins & bubbling lava caldera pools
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const vein of STORY_VOLCANO_FISSURES) {
      ctx.beginPath();
      ctx.moveTo(vein[0][0], vein[0][1]);
      for (let i = 1; i < vein.length; i++) {
        ctx.lineTo(vein[i][0], vein[i][1]);
      }
      ctx.strokeStyle = `rgba(220, 38, 38, ${(0.42 + pulse * 0.18).toFixed(3)})`;
      ctx.lineWidth = 28;
      ctx.stroke();
      ctx.strokeStyle = `rgba(249, 115, 22, ${(0.68 + pulse * 0.22).toFixed(3)})`;
      ctx.lineWidth = 14;
      ctx.stroke();
      ctx.strokeStyle = `rgba(254, 240, 138, ${(0.64 + pulse * 0.26).toFixed(3)})`;
      ctx.lineWidth = 5;
      ctx.stroke();
    }
    for (let i = 0; i < STORY_VOLCANO_POOLS.length; i++) {
      const p = STORY_VOLCANO_POOLS[i];
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot ?? 0);
      ctx.fillStyle = `rgba(220, 38, 38, ${(0.55 + pulse * 0.18).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(249, 115, 22, ${(0.72 + pulse * 0.2).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.rx * 0.76, p.ry * 0.76, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(254, 240, 138, ${(0.58 + pulse * 0.26).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.rx * 0.4, p.ry * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  if (zoneName === 'Geleira Cristalina') {
    // Shimmering frozen glacial mirrors & crystalline reflection bands
    ctx.save();
    for (const s of STORY_GLACIER_SHEETS) {
      ctx.fillStyle = 'rgba(125, 211, 252, 0.38)';
      ctx.beginPath();
      ctx.ellipse(s.x, s.y, s.rx, s.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(240, 249, 255, 0.72)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      // Crisp diagonal ice specular glint
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(s.x - s.rx * 0.45, s.y + s.ry * 0.22);
      ctx.lineTo(s.x + s.rx * 0.25, s.y - s.ry * 0.35);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (zoneName === 'Santuário do Eclipse') {
    // Ancient celestial sanctuary floor with rotating golden rune circles
    ctx.save();
    const rot = reducedMotion ? 0 : ambientTime * 0.14;
    ctx.translate(0, 0);
    ctx.strokeStyle = `rgba(250, 204, 21, ${(0.28 + pulse * 0.16).toFixed(3)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 260, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(192, 132, 252, ${(0.34 + pulse * 0.18).toFixed(3)})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 175, 0, Math.PI * 2);
    ctx.stroke();

    ctx.rotate(rot);
    // 8-pointed eclipse star etched into the sanctum floor
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.moveTo(Math.cos(a) * 110, Math.sin(a) * 110);
      ctx.lineTo(Math.cos(a) * 260, Math.sin(a) * 260);
    }
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.25)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (zoneName === 'Selva Esmeralda') {
    // Winding emerald jungle stream & lily pads
    ctx.save();
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-540, -180);
    ctx.bezierCurveTo(-220, -40, 120, -240, 520, 120);
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.34)';
    ctx.lineWidth = 64;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.32)';
    ctx.lineWidth = 36;
    ctx.stroke();
    const pads = [[-260, -100], [40, -120], [280, 10], [-90, 210]];
    for (const [lx, ly] of pads) {
      ctx.fillStyle = 'rgba(34, 197, 94, 0.55)';
      ctx.beginPath();
      ctx.arc(lx, ly, 24, 0.3, Math.PI * 2 - 0.15);
      ctx.lineTo(lx, ly);
      ctx.fill();
    }
    // Thorny jungle bramble patches (interactive 'thorns' scenario hazard)
    for (let i = 0; i < STORY_JUNGLE_THORNS.length; i++) {
      const th = STORY_JUNGLE_THORNS[i];
      ctx.save();
      ctx.translate(th.x, th.y);
      ctx.rotate(th.rot ?? 0);
      ctx.fillStyle = 'rgba(20, 83, 45, 0.58)';
      ctx.beginPath();
      ctx.ellipse(0, 0, th.rx, th.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(132, 204, 22, 0.62)';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      // Tangled thorny vines & crisp thorn barbs
      ctx.strokeStyle = 'rgba(74, 222, 128, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-th.rx * 0.72, -th.ry * 0.18);
      ctx.quadraticCurveTo(0, th.ry * 0.42, th.rx * 0.72, -th.ry * 0.15);
      ctx.moveTo(-th.rx * 0.62, th.ry * 0.3);
      ctx.quadraticCurveTo(0, -th.ry * 0.45, th.rx * 0.64, th.ry * 0.22);
      ctx.stroke();
      ctx.fillStyle = 'rgba(251, 113, 133, 0.85)';
      for (let s = 0; s < 10; s++) {
        const a = (s / 10) * Math.PI * 2 + i * 0.4;
        const bx = Math.cos(a) * th.rx * 0.68;
        const by = Math.sin(a) * th.ry * 0.68;
        ctx.beginPath();
        ctx.moveTo(bx, by - 5.5);
        ctx.lineTo(bx + 3.2, by + 3.2);
        ctx.lineTo(bx - 3.2, by + 3.2);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  if (zoneName === 'Pântano das Brumas') {
    // Bubbling toxic bog pools
    ctx.save();
    for (let i = 0; i < STORY_BOG_POOLS.length; i++) {
      const b = STORY_BOG_POOLS[i];
      ctx.fillStyle = 'rgba(88, 28, 135, 0.46)';
      ctx.beginPath();
      ctx.ellipse(b.x, b.y, b.rx, b.ry, b.rot ?? 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(163, 230, 53, ${(0.34 + pulse * 0.22).toFixed(3)})`;
      ctx.lineWidth = 2.8;
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (zoneName === 'Dunas Escarlates') {
    // Sweeping wind-carved crimson sand ridges
    ctx.save();
    ctx.lineCap = 'round';
    for (let row = -360; row <= 360; row += 145) {
      ctx.beginPath();
      ctx.moveTo(-560, row);
      ctx.quadraticCurveTo(-180, row - 55, 160, row + 30);
      ctx.quadraticCurveTo(380, row + 70, 560, row - 20);
      ctx.strokeStyle = 'rgba(253, 186, 116, 0.28)';
      ctx.lineWidth = 18;
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (zoneName === 'Caverna de Cristal') {
    // Faceted glowing crystal floor prisms
    ctx.save();
    for (const sh of STORY_CRYSTAL_SHARDS) {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + 0.2;
        const px = sh.x + Math.cos(a) * sh.r;
        const py = sh.y + Math.sin(a) * sh.r * 0.78;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = sh.c;
      ctx.fill();
      ctx.strokeStyle = `rgba(224, 242, 254, ${(0.35 + pulse * 0.25).toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (zoneName === 'Usina Trovejante') {
    // High-voltage conduit grid & central dynamo ring
    ctx.save();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.24)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-520, 0);
    ctx.lineTo(520, 0);
    ctx.moveTo(0, -520);
    ctx.lineTo(0, 520);
    ctx.stroke();
    ctx.strokeStyle = `rgba(250, 204, 21, ${(0.36 + pulse * 0.28).toFixed(3)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 145, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.34)';
    ctx.beginPath();
    ctx.arc(0, 0, 82, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (zoneName === 'Jardim dos Cogumelos') {
    // Bioluminescent fairy rings of spores
    ctx.save();
    for (const rg of STORY_SPORE_RINGS) {
      ctx.strokeStyle = rg.c;
      ctx.lineWidth = 4;
      ctx.setLineDash([14, 12]);
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
    return;
  }

  if (zoneName === 'Abismo Submerso') {
    // Concentric deep-sea caustics & coral trench rings
    ctx.save();
    for (let i = 1; i <= 3; i++) {
      const r = 110 * i + (reducedMotion ? 0 : Math.sin(ambientTime * 1.4 + i) * 8);
      ctx.strokeStyle = `rgba(56, 189, 248, ${(0.32 - i * 0.06).toFixed(3)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (zoneName === 'Ruínas do Deserto') {
    // Ancient golden sandstone temple courtyard tiles
    ctx.save();
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.32)';
    ctx.lineWidth = 3;
    ctx.strokeRect(-260, -260, 520, 520);
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.22)';
    ctx.strokeRect(-165, -165, 330, 330);
    ctx.beginPath();
    ctx.arc(0, 0, 95, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(234, 179, 8, 0.16)';
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (zoneName === 'Pico das Nuvens') {
    // Drifting sunlit cloud billows beneath the sky plateau
    ctx.save();
    const drift = reducedMotion ? 0 : Math.sin(ambientTime * 0.7) * 18;
    for (let i = 0; i < STORY_CLOUD_POCKETS.length; i++) {
      const [bx, by, r] = STORY_CLOUD_POCKETS[i];
      const cx = i === 0 || i === 3 ? bx + drift : bx - drift;
      const cy = by;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.26)';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.arc(cx + r * 0.65, cy + 12, r * 0.72, 0, Math.PI * 2);
      ctx.arc(cx - r * 0.6, cy + 16, r * 0.68, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (zoneName === 'Vale dos Dragões') {
    // Draconic crest carved into the canyon floor
    ctx.save();
    ctx.strokeStyle = `rgba(167, 139, 250, ${(0.3 + pulse * 0.2).toFixed(3)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 210, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-210, 0);
    ctx.lineTo(0, -155);
    ctx.lineTo(210, 0);
    ctx.lineTo(0, 155);
    ctx.closePath();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.34)';
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (zoneName === 'Forja de Aço') {
    // Rotating metallic foundry gear inlay + glowing molten furnace core
    ctx.save();
    const rot = reducedMotion ? 0 : ambientTime * 0.22;
    ctx.translate(0, 0);
    ctx.fillStyle = `rgba(234, 88, 12, ${(0.28 + pulse * 0.18).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(0, 0, 115, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(251, 146, 60, ${(0.24 + pulse * 0.16).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(0, 0, 68, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(rot);
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.30)';
    ctx.lineWidth = 10;
    ctx.setLineDash([28, 18]);
    ctx.beginPath();
    ctx.arc(0, 0, 190, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = `rgba(251, 146, 60, ${(0.48 + pulse * 0.24).toFixed(3)})`;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 115, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (zoneName === 'Floresta Assombrada') {
    // Eerie spectral ritual lantern circles
    ctx.save();
    for (const [lx, ly] of STORY_HAUNTED_LANTERNS) {
      ctx.fillStyle = `rgba(192, 132, 252, ${(0.14 + pulse * 0.14).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(lx, ly, 78, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.36)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(lx, ly, 42, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (zoneName === 'Cânion Tóxico') {
    // Glowing acid fissures cutting through purple stone
    ctx.save();
    ctx.lineCap = 'round';
    for (const st of STORY_ACID_STREAMS) {
      ctx.beginPath();
      ctx.moveTo(st[0][0], st[0][1]);
      for (let i = 1; i < st.length; i++) ctx.lineTo(st[i][0], st[i][1]);
      ctx.strokeStyle = `rgba(132, 204, 22, ${(0.38 + pulse * 0.2).toFixed(3)})`;
      ctx.lineWidth = 24;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(217, 249, 157, 0.62)';
      ctx.lineWidth = 6;
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (zoneName === 'Cidadela Psíquica') {
    // Rotating cosmic astrolabe geometry
    ctx.save();
    const rot = reducedMotion ? 0 : ambientTime * 0.18;
    ctx.rotate(rot);
    ctx.strokeStyle = 'rgba(244, 114, 182, 0.34)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 3);
      ctx.beginPath();
      ctx.ellipse(0, 0, 245, 92, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.42)';
    ctx.beginPath();
    ctx.arc(0, 0, 105, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (zoneName === 'Trono do Infinito') {
    // Hoopa's concentric golden portal rings etched into the final sanctum
    ctx.save();
    const rot = reducedMotion ? 0 : ambientTime * 0.24;
    ctx.strokeStyle = `rgba(253, 224, 71, ${(0.38 + pulse * 0.22).toFixed(3)})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 285, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(232, 121, 249, ${(0.38 + pulse * 0.22).toFixed(3)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 195, 0, Math.PI * 2);
    ctx.stroke();
    ctx.rotate(rot);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const rx = Math.cos(a) * 240;
      const ry = Math.sin(a) * 240;
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.48)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(rx, ry, 42, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

/**
 * Renders the compact sunlit grassy clearing for Arena Mode:
 * - Vibrant meadow grass with non-blocking decorative grass patches & wildflowers
 * - A warm sandy-tan circular central dirt clearing at (0,0) with organic stepped pixel edges
 * - Decorative fallen logs & stones tucked strictly along the outer foliage border (zero interior obstacles)
 */
export function drawArenaClearingFloor(
  ctx: CanvasRenderingContext2D,
  worldHalf: number,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  ambientTime: number,
  reducedMotion = false
): void {
  const pal = getForestZonePalette('Arena da Clareira');
  const tileSize = 48;
  const clearingRadius = worldHalf + 26;

  const leftEdge = camX - viewW * 0.5 - 60;
  const topEdge = camY - viewH * 0.5 - 60;
  ctx.fillStyle = pal.deepFloor;
  ctx.fillRect(leftEdge, topEdge, viewW + 120, viewH + 120);

  // Clip sunlit meadow floor strictly inside the rounded circular clearing
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, clearingRadius, 0, Math.PI * 2);
  ctx.clip();

  ctx.fillStyle = pal.grassA;
  ctx.fillRect(-clearingRadius - 4, -clearingRadius - 4, clearingRadius * 2 + 8, clearingRadius * 2 + 8);

  const startCol = Math.max(
    -Math.ceil(clearingRadius / tileSize) - 1,
    Math.floor((camX - viewW * 0.5) / tileSize) - 1
  );
  const endCol = Math.min(
    Math.ceil(clearingRadius / tileSize) + 1,
    Math.ceil((camX + viewW * 0.5) / tileSize) + 1
  );
  const startRow = Math.max(
    -Math.ceil(clearingRadius / tileSize) - 1,
    Math.floor((camY - viewH * 0.5) / tileSize) - 1
  );
  const endRow = Math.min(
    Math.ceil(clearingRadius / tileSize) + 1,
    Math.ceil((camY + viewH * 0.5) / tileSize) + 1
  );

  // Subtle sunny meadow grass variation
  for (let r = startRow; r <= endRow; r++) {
    for (let c = startCol; c <= endCol; c++) {
      const tx = c * tileSize;
      const ty = r * tileSize;
      if (Math.hypot(tx + tileSize * 0.5, ty + tileSize * 0.5) > clearingRadius + tileSize * 0.8) {
        continue;
      }
      const h = tileHash(c, r);
      if (((c + r) & 1) === 0 || (h & 3) === 0) {
        ctx.fillStyle = pal.grassB;
        ctx.fillRect(tx, ty, tileSize, tileSize);
      }
    }
  }

  // Soft sunlit halo across the rounded meadow clearing
  const sunGrad = ctx.createRadialGradient(0, -10, 40, 0, 0, clearingRadius);
  sunGrad.addColorStop(0, 'rgba(254, 240, 138, 0.14)');
  sunGrad.addColorStop(0.55, 'rgba(134, 239, 172, 0.05)');
  sunGrad.addColorStop(1, 'rgba(10, 32, 16, 0.22)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(-clearingRadius, -clearingRadius, clearingRadius * 2, clearingRadius * 2);

  // Signature central sandy-tan dirt clearing circle with organic pixel-art stepped rim
  const dirtOuterR = 152;
  const pixelStep = 6;
  for (let py = -dirtOuterR - 18; py <= dirtOuterR + 18; py += pixelStep) {
    for (let px = -dirtOuterR - 18; px <= dirtOuterR + 18; px += pixelStep) {
      const angle = Math.atan2(py, px);
      const wobble =
        Math.sin(angle * 7 + 0.6) * 7 +
        Math.cos(angle * 11 - 1.2) * 4 +
        Math.sin(angle * 17) * 2.5;
      const dist = Math.hypot(px, py * 1.06);
      const effRadius = dirtOuterR + wobble;
      if (dist <= effRadius) {
        const edgeRatio = dist / effRadius;
        if (edgeRatio > 0.9) {
          ctx.fillStyle = pal.dirtDark;
        } else if (edgeRatio > 0.58) {
          ctx.fillStyle = pal.dirtLight;
        } else {
          ctx.fillStyle = '#E1B56E';
        }
        ctx.fillRect(px, py, pixelStep, pixelStep);
      }
    }
  }

  // Subtle warm pebbles & textured soil specks inside the central dirt patch
  for (let i = 0; i < 28; i++) {
    const h = tileHash(i + 41, i * 3 + 17);
    const a = ((h % 360) * Math.PI) / 180;
    const rad = 18 + ((h >>> 8) % 108);
    const sx = Math.round(Math.cos(a) * rad);
    const sy = Math.round(Math.sin(a) * rad * 0.92);
    ctx.fillStyle = (h & 1) === 0 ? '#C28F4A' : '#ECC683';
    ctx.fillRect(sx, sy, 4 + (h % 3), 3);
  }

  // Non-blocking lush meadow grass mounds, swaying tufts, and wildflowers outside the dirt circle
  for (let r = startRow; r <= endRow; r++) {
    for (let c = startCol; c <= endCol; c++) {
      const tx = c * tileSize;
      const ty = r * tileSize;
      const cx = tx + tileSize * 0.5;
      const cy = ty + tileSize * 0.5;
      if (Math.hypot(cx, cy) > worldHalf - 22) continue;
      if (Math.hypot(cx, cy * 1.04) < dirtOuterR + 24) continue;

      const h = tileHash(c + 200, r + 200);
      const mod = h % 29;

      if (mod === 2 || mod === 15) {
        // Non-blocking rounded lush GBA grass clump (matching reference clearing patches)
        const gx = Math.round(tx + 10 + ((h >>> 4) % 20));
        const gy = Math.round(ty + 14 + ((h >>> 8) % 18));
        const wind = sampleMistWind(gx, gy, ambientTime, h, reducedMotion);
        ctx.fillStyle = pal.grassTuftDark;
        ctx.beginPath();
        ctx.ellipse(gx, gy + 3, 21, 9, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#4E8F30';
        ctx.beginPath();
        ctx.ellipse(gx, gy + 1, 18, 7, 0, 0, Math.PI * 2);
        ctx.fill();

        for (let b = -14; b <= 14; b += 4) {
          const bh = 6 + (Math.abs(b * 7 + h) % 5);
          const lean = wind * 2.4;
          ctx.fillStyle = (b + h) % 2 === 0 ? pal.grassTuftLight : '#6FC049';
          ctx.fillRect(Math.round(gx + b + lean * 0.4), gy - bh, 2, bh + 1);
        }
      } else if (mod === 5 || mod === 11 || mod === 21 || mod === 26) {
        const gx = tx + 10 + ((h >>> 5) % 26);
        const gy = ty + 14 + ((h >>> 9) % 22);
        const wind = sampleMistWind(gx, gy, ambientTime, h, reducedMotion);
        drawSwayingGrassTuft(ctx, gx, gy, wind, pal, (mod & 1) === 1);
      } else if (mod === 8 || mod === 18 || mod === 24) {
        const fx = tx + 10 + ((h >>> 6) % 24);
        const fy = ty + 12 + ((h >>> 10) % 22);
        const wind = sampleMistWind(fx, fy, ambientTime, h, reducedMotion);
        const sway = wind * 2.1;
        const isWildBerry = (h % 5) === 0;
        const ambientSprite = isWildBerry
          ? pickAmbientBerryForZone('Arena da Clareira', h >>> 3)
          : pickAmbientFlowerForZone('Arena da Clareira', h >>> 2);

        if (ambientSprite) {
          const size = isWildBerry ? 15 + (h % 4) : 20 + (h % 6);
          ctx.fillStyle = 'rgba(7, 20, 12, 0.28)';
          ctx.beginPath();
          ctx.ellipse(fx, fy + 4, size * 0.34, size * 0.14, 0, 0, Math.PI * 2);
          ctx.fill();
          const prevSmooth = ctx.imageSmoothingEnabled;
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(
            ambientSprite.canvas,
            Math.round(fx - size * 0.5 + sway * (isWildBerry ? 0.2 : 0.65)),
            Math.round(fy - size + 6),
            size,
            size
          );
          ctx.imageSmoothingEnabled = prevSmooth;
        } else {
          const flowerColor =
            (h & 3) === 0 ? pal.flowerA : (h & 3) === 1 ? pal.flowerB : pal.flowerC;

          ctx.fillStyle = pal.grassTuftDark;
          ctx.fillRect(fx - 1, fy + 2, 3, 2);
          ctx.fillRect(fx + 6, fy + 5, 3, 2);

          ctx.fillStyle = flowerColor;
          ctx.fillRect(fx - 2 + sway, fy - 1.5, 4, 3);
          ctx.fillRect(fx + 5 + sway * 0.9, fy + 1.5, 3, 3);
          ctx.fillStyle = '#F59E0B';
          ctx.fillRect(fx - 1 + sway, fy - 0.5, 2, 1.2);
        }
      }
    }
  }

  // Smooth circular forest-edge shadow band cast by perimeter trees onto the rounded rim
  const rimShadeGrad = ctx.createRadialGradient(
    0,
    0,
    Math.max(40, worldHalf - 52),
    0,
    0,
    clearingRadius
  );
  rimShadeGrad.addColorStop(0, 'rgba(6, 20, 10, 0)');
  rimShadeGrad.addColorStop(0.55, pal.forestShade);
  rimShadeGrad.addColorStop(1, pal.forestShade);
  ctx.fillStyle = rimShadeGrad;
  ctx.fillRect(-clearingRadius, -clearingRadius, clearingRadius * 2, clearingRadius * 2);

  // Decorative non-blocking border logs tucked along the rounded perimeter rim
  const edgeLogs = [
    { angle: -2.42, dist: worldHalf - 16, w: 28, h: 10 },
    { angle: -0.58, dist: worldHalf - 18, w: 28, h: 10 },
    { angle: 2.02, dist: worldHalf - 14, w: 32, h: 10 },
  ];
  for (const spec of edgeLogs) {
    const lx = Math.round(Math.cos(spec.angle) * spec.dist - spec.w * 0.5);
    const ly = Math.round(Math.sin(spec.angle) * spec.dist - spec.h * 0.5);
    if (
      lx + spec.w < camX - viewW * 0.5 - 40 ||
      lx > camX + viewW * 0.5 + 40 ||
      ly + spec.h < camY - viewH * 0.5 - 40 ||
      ly > camY + viewH * 0.5 + 40
    ) {
      continue;
    }
    ctx.fillStyle = pal.barkOutline;
    ctx.fillRect(lx - 1, ly - 1, spec.w + 2, spec.h + 2);
    ctx.fillStyle = pal.barkDark;
    ctx.fillRect(lx, ly, spec.w, spec.h);
    ctx.fillStyle = pal.barkLight;
    ctx.fillRect(lx + 2, ly + 2, spec.w - 6, 3);
    ctx.fillStyle = pal.mossMid;
    ctx.fillRect(lx + 6, ly - 1, 9, 4);
  }

  ctx.restore();
}

// ==================== DENSE IMPASSABLE FOREST PERIMETER ====================

/**
 * Renders the dense, impassable multi-row forest wall framing the clearing (square or circular).
 * - layer = 'back': draws outer canopy backdrop, thick perimeter hedges, North wall trees,
 *   and West/East wall trees (behind entities).
 * - layer = 'front': draws South wall dense tree canopy overhanging the southern boundary
 *   (in front of entities) so the player feels nestled inside a true forest clearing.
 */
export function drawDenseForestPerimeter(
  ctx: CanvasRenderingContext2D,
  worldHalf: number,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  zoneName: string,
  ambientTime: number,
  reducedMotion: boolean,
  layer: 'back' | 'front',
  isCircular = false
): void {
  const pal = getForestZonePalette(zoneName);
  const minVisX = camX - viewW * 0.5 - 90;
  const maxVisX = camX + viewW * 0.5 + 90;
  const minVisY = camY - viewH * 0.5 - 90;
  const maxVisY = camY + viewH * 0.5 + 90;

  const colStep = 50;
  const rowStep = 46;

  if (isCircular) {
    const splitY = Math.round(worldHalf * 0.34);
    const treeMinDist = worldHalf + 15;

    if (layer === 'back') {
      // 1) Dense circular underbrush hedge ring framing the rounded clearing
      drawCircularUnderbrush(
        ctx,
        worldHalf,
        minVisX,
        maxVisX,
        minVisY,
        maxVisY,
        pal,
        ambientTime,
        reducedMotion
      );
    }

    const rStart = Math.floor((minVisY - 40) / rowStep) - 1;
    const rEnd = Math.ceil((maxVisY + 95) / rowStep) + 1;
    for (let r = rStart; r <= rEnd; r++) {
      const baseY = r * rowStep;
      const stagger = (r & 1) * (colStep * 0.5);
      const cStart = Math.floor((minVisX - stagger) / colStep) - 1;
      const cEnd = Math.ceil((maxVisX - stagger) / colStep) + 1;
      for (let c = cStart; c <= cEnd; c++) {
        const h = tileHash(c + 1200, r + 1200);
        const tx = c * colStep + stagger + ((h % 13) - 6);
        const ty = baseY + (((h >>> 4) % 11) - 5);
        const dist = Math.hypot(tx, ty);
        if (dist < treeMinDist) continue;
        if (layer === 'back' && ty > splitY) continue;
        if (layer === 'front' && ty <= splitY) continue;

        drawDenseBorderTree(
          ctx,
          tx,
          ty,
          h,
          pal,
          ambientTime,
          reducedMotion,
          dist < worldHalf + 60,
          dist > worldHalf + 118
        );
      }
    }
    return;
  }

  if (layer === 'back') {
    // 1) Dense dark underbrush hedges sealing all 4 clearing edges right along ±worldHalf
    drawBorderUnderbrush(
      ctx,
      worldHalf,
      minVisX,
      maxVisX,
      minVisY,
      maxVisY,
      pal,
      ambientTime,
      reducedMotion
    );

    // 2) NORTH dense forest wall — dynamically fills up to the top of any screen size
    if (minVisY < -worldHalf + 90) {
      const startRowIdx = Math.max(0, Math.floor((-worldHalf - 8 - (maxVisY + 75)) / rowStep));
      const endRowIdx = Math.max(0, Math.ceil((-worldHalf - 8 - (minVisY - 40)) / rowStep));
      // Draw from farthest back (largest rIdx) toward clearing edge (rIdx = 0)
      for (let rIdx = endRowIdx; rIdx >= startRowIdx; rIdx--) {
        const baseY = -worldHalf - 8 - rIdx * rowStep;
        if (baseY + 80 < minVisY || baseY - 95 > maxVisY) continue;
        const stagger = (rIdx & 1) * (colStep * 0.5);
        const cStart = Math.floor((minVisX - stagger) / colStep) - 1;
        const cEnd = Math.ceil((maxVisX - stagger) / colStep) + 1;
        for (let c = cStart; c <= cEnd; c++) {
          const h = tileHash(c + 900, rIdx + 100);
          const tx = c * colStep + stagger + ((h % 13) - 6);
          const ty = baseY + (((h >>> 4) % 11) - 5);
          drawDenseBorderTree(
            ctx,
            tx,
            ty,
            h,
            pal,
            ambientTime,
            reducedMotion,
            rIdx === 0,
            rIdx >= 2
          );
        }
      }
    }

    // 3) WEST & EAST dense forest walls — dynamically fills out to left/right screen edges
    const showWest = minVisX < -worldHalf + 90;
    const showEast = maxVisX > worldHalf - 90;
    if (showWest || showEast) {
      const rStart = Math.max(
        Math.floor((-worldHalf - 8) / rowStep),
        Math.floor((minVisY - 40) / rowStep)
      );
      const rEnd = Math.min(
        Math.ceil((worldHalf + 34) / rowStep),
        Math.ceil((maxVisY + 75) / rowStep)
      );

      const westMaxCol = showWest
        ? Math.max(0, Math.ceil((-worldHalf - 16 - (minVisX - 50)) / colStep))
        : -1;
      const westMinCol = showWest
        ? Math.max(0, Math.floor((-worldHalf - 16 - (maxVisX + 50)) / colStep))
        : 0;

      const eastMaxCol = showEast
        ? Math.max(0, Math.ceil((maxVisX + 50 - (worldHalf + 16)) / colStep))
        : -1;
      const eastMinCol = showEast
        ? Math.max(0, Math.floor((minVisX - 50 - (worldHalf + 16)) / colStep))
        : 0;

      for (let r = rStart; r <= rEnd; r++) {
        const baseY = r * rowStep;
        if (showWest) {
          for (let ci = westMaxCol; ci >= westMinCol; ci--) {
            const bx = -worldHalf - 16 - ci * colStep;
            const h = tileHash(ci + 300, r + 500);
            const staggerY = (ci & 1) * 20;
            const tx = bx + ((h % 11) - 5);
            const ty = baseY + staggerY + (((h >>> 4) % 9) - 4);
            drawDenseBorderTree(
              ctx,
              tx,
              ty,
              h,
              pal,
              ambientTime,
              reducedMotion,
              ci === 0,
              ci >= 2
            );
          }
        }
        if (showEast) {
          for (let ci = eastMaxCol; ci >= eastMinCol; ci--) {
            const bx = worldHalf + 16 + ci * colStep;
            const h = tileHash(ci + 700, r + 500);
            const staggerY = (ci & 1) * 20;
            const tx = bx + ((h % 11) - 5);
            const ty = baseY + staggerY + (((h >>> 4) % 9) - 4);
            drawDenseBorderTree(
              ctx,
              tx,
              ty,
              h,
              pal,
              ambientTime,
              reducedMotion,
              ci === 0,
              ci >= 2
            );
          }
        }
      }
    }
    return;
  }

  // layer === 'front': SOUTH dense forest wall — overhangs bottom clearing edge & fills down to screen bottom
  if (maxVisY > worldHalf - 95) {
    const startRowIdx = Math.max(0, Math.floor((minVisY - 40 - (worldHalf + 34)) / rowStep));
    const endRowIdx = Math.max(0, Math.ceil((maxVisY + 95 - (worldHalf + 34)) / rowStep));
    for (let rIdx = startRowIdx; rIdx <= endRowIdx; rIdx++) {
      const baseY = worldHalf + 34 + rIdx * rowStep;
      if (baseY + 80 < minVisY || baseY - 105 > maxVisY) continue;
      const stagger = (rIdx & 1) * (colStep * 0.5);
      const cStart = Math.floor((minVisX - stagger) / colStep) - 1;
      const cEnd = Math.ceil((maxVisX - stagger) / colStep) + 1;
      for (let c = cStart; c <= cEnd; c++) {
        const h = tileHash(c + 1400, rIdx + 800);
        const tx = c * colStep + stagger + ((h % 13) - 6);
        const ty = baseY + (((h >>> 4) % 11) - 5);
        drawDenseBorderTree(
          ctx,
          tx,
          ty,
          h,
          pal,
          ambientTime,
          reducedMotion,
          rIdx === 0,
          rIdx >= 2
        );
      }
    }
  }
}

interface CachedBorderSprites {
  bushPlain: HTMLCanvasElement;
  bushAccent: HTMLCanvasElement;
  pineFront: HTMLCanvasElement;
  pineDeep: HTMLCanvasElement;
  oakFront: HTMLCanvasElement;
  oakDeep: HTMLCanvasElement;
}

const borderSpriteCache = new Map<string, CachedBorderSprites>();

function getBorderSpriteKey(pal: ForestZonePalette): string {
  return `${pal.foliageDeep}|${pal.foliageMid}|${pal.pineMid}|${pal.barkDark}`;
}

function bakeBorderTreeSprite(
  pal: ForestZonePalette,
  isPine: boolean,
  isDeepForest: boolean
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  // Anchor trunk base at (64, 102)
  ctx.translate(64, 102);

  if (!isDeepForest) {
    const trunkW = 16;
    const trunkH = 22;
    ctx.fillStyle = pal.barkOutline;
    ctx.fillRect(-Math.floor(trunkW / 2) - 2, -trunkH + 6, trunkW + 4, trunkH + 4);
    ctx.fillStyle = pal.barkDark;
    ctx.fillRect(-Math.floor(trunkW / 2), -trunkH + 8, trunkW, trunkH);
    ctx.fillStyle = pal.barkMid;
    ctx.fillRect(
      -Math.floor(trunkW / 2) + 2,
      -trunkH + 8,
      Math.max(4, Math.floor(trunkW * 0.45)),
      trunkH - 2
    );
  }

  if (isPine) {
    const w1 = 34;
    const w2 = 27;
    const w3 = 18;
    const drawTier = (ty: number, tw: number, th: number, fill: string, light: string) => {
      ctx.beginPath();
      ctx.moveTo(0, ty - th);
      ctx.lineTo(tw, ty);
      ctx.lineTo(tw * 0.5, ty + 5);
      ctx.lineTo(0, ty + 2);
      ctx.lineTo(-tw * 0.5, ty + 5);
      ctx.lineTo(-tw, ty);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = pal.foliageOutline;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, ty - th + 3);
      ctx.lineTo(-tw * 0.72, ty - 2);
      ctx.lineTo(tw * 0.1, ty - 4);
      ctx.closePath();
      ctx.fillStyle = light;
      ctx.fill();
    };

    if (isDeepForest) {
      drawTier(-14, w1, 30, pal.foliageDeep, pal.pineDark);
      drawTier(-32, w2, 28, pal.pineDark, pal.pineMid);
      drawTier(-49, w3, 24, pal.pineDark, pal.pineMid);
    } else {
      drawTier(-14, w1, 30, pal.pineDark, pal.pineMid);
      drawTier(-32, w2, 28, pal.pineMid, pal.pineLight);
      drawTier(-49, w3, 24, pal.pineMid, pal.foliageHighlight);
    }
  } else {
    const r = 34;
    const cy = -30;

    ctx.fillStyle = pal.foliageOutline;
    ctx.beginPath();
    ctx.arc(0, cy - 4, r + 2.5, 0, Math.PI * 2);
    ctx.arc(-r * 0.52, cy + 7, r * 0.68 + 2, 0, Math.PI * 2);
    ctx.arc(r * 0.52, cy + 7, r * 0.68 + 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = pal.foliageDeep;
    ctx.beginPath();
    ctx.arc(0, cy - 4, r, 0, Math.PI * 2);
    ctx.arc(-r * 0.52, cy + 7, r * 0.66, 0, Math.PI * 2);
    ctx.arc(r * 0.52, cy + 7, r * 0.66, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isDeepForest ? pal.foliageDeep : pal.foliageDark;
    ctx.beginPath();
    ctx.arc(0, cy - 7, r * 0.9, 0, Math.PI * 2);
    ctx.arc(-r * 0.44, cy + 2, r * 0.56, 0, Math.PI * 2);
    ctx.arc(r * 0.44, cy + 2, r * 0.56, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isDeepForest ? pal.foliageDark : pal.foliageMid;
    ctx.beginPath();
    ctx.arc(-4, cy - 12, r * 0.72, 0, Math.PI * 2);
    ctx.arc(r * 0.3, cy - 7, r * 0.46, 0, Math.PI * 2);
    ctx.fill();

    if (!isDeepForest) {
      ctx.fillStyle = pal.foliageLight;
      ctx.beginPath();
      ctx.arc(-6, cy - 16, r * 0.46, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = pal.foliageHighlight;
      ctx.fillRect(-12, Math.round(cy - r * 0.62), 9, 4);
      ctx.fillRect(-2, Math.round(cy - r * 0.72), 7, 3);
    } else {
      ctx.fillStyle = pal.foliageMid;
      ctx.beginPath();
      ctx.arc(-6, cy - 15, r * 0.38, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return c;
}

function bakeBorderBushSprite(pal: ForestZonePalette, withAccent: boolean): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 56;
  c.height = 56;
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  const r = 21;
  ctx.translate(28, 28);

  ctx.fillStyle = pal.foliageOutline;
  ctx.beginPath();
  ctx.arc(0, 0, r + 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = pal.foliageDeep;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = pal.foliageDark;
  ctx.beginPath();
  ctx.arc(-2, -3, r * 0.78, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = pal.foliageMid;
  ctx.fillRect(Math.round(-r * 0.45), Math.round(-r * 0.55), Math.round(r * 0.65), 4);
  if (withAccent) {
    ctx.fillStyle = pal.canopyAccent;
    ctx.fillRect(-3, -3, 3, 3);
    ctx.fillRect(4, 1, 3, 3);
  }
  return c;
}

function getBorderSprites(pal: ForestZonePalette): CachedBorderSprites | null {
  if (typeof document === 'undefined') return null;
  const key = getBorderSpriteKey(pal);
  let cached = borderSpriteCache.get(key);
  if (cached) return cached;
  cached = {
    bushPlain: bakeBorderBushSprite(pal, false),
    bushAccent: bakeBorderBushSprite(pal, true),
    pineFront: bakeBorderTreeSprite(pal, true, false),
    pineDeep: bakeBorderTreeSprite(pal, true, true),
    oakFront: bakeBorderTreeSprite(pal, false, false),
    oakDeep: bakeBorderTreeSprite(pal, false, true),
  };
  borderSpriteCache.set(key, cached);
  return cached;
}

function drawBushClusterNode(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  seed: number,
  pal: ForestZonePalette,
  ambientTime: number,
  reducedMotion: boolean
): void {
  const sprites = getBorderSprites(pal);
  const r = 18 + (seed % 7);
  const rustle = sampleMistWind(x, y, ambientTime, seed, reducedMotion) * 1.2;
  if (sprites) {
    const img = (seed & 7) === 0 ? sprites.bushAccent : sprites.bushPlain;
    const drawSize = (r / 21) * 56;
    ctx.drawImage(img, x + rustle * 0.5 - drawSize * 0.5, y - drawSize * 0.5, drawSize, drawSize);
    return;
  }

  ctx.fillStyle = pal.foliageOutline;
  ctx.beginPath();
  ctx.arc(x + rustle * 0.45, y, r + 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = pal.foliageDeep;
  ctx.beginPath();
  ctx.arc(x + rustle * 0.45, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawCircularUnderbrush(
  ctx: CanvasRenderingContext2D,
  worldHalf: number,
  minVisX: number,
  maxVisX: number,
  minVisY: number,
  maxVisY: number,
  pal: ForestZonePalette,
  ambientTime: number,
  reducedMotion: boolean
): void {
  const ringRadius = worldHalf + 9;
  const count = Math.max(48, Math.round((Math.PI * 2 * ringRadius) / 30));
  for (let i = 0; i < count; i++) {
    const angle = (i * Math.PI * 2) / count;
    const h = tileHash(i + 50, i * 7 + 19);
    const rad = ringRadius + ((h % 7) - 3);
    const bx = Math.round(Math.cos(angle) * rad);
    const by = Math.round(Math.sin(angle) * rad);
    if (bx < minVisX - 30 || bx > maxVisX + 30 || by < minVisY - 30 || by > maxVisY + 30) {
      continue;
    }
    drawBushClusterNode(ctx, bx, by, h, pal, ambientTime, reducedMotion);
  }
}

function drawBorderUnderbrush(
  ctx: CanvasRenderingContext2D,
  worldHalf: number,
  minVisX: number,
  maxVisX: number,
  minVisY: number,
  maxVisY: number,
  pal: ForestZonePalette,
  ambientTime: number,
  reducedMotion: boolean
): void {
  const bushStep = 34;

  // North & South bush seams
  const xStart = Math.max(-worldHalf - 20, Math.floor(minVisX / bushStep) * bushStep);
  const xEnd = Math.min(worldHalf + 20, Math.ceil(maxVisX / bushStep) * bushStep);
  if (minVisY < -worldHalf + 45) {
    for (let x = xStart; x <= xEnd; x += bushStep) {
      const h = tileHash(x, -worldHalf);
      drawBushClusterNode(ctx, x, -worldHalf + 4 + (h % 6), h, pal, ambientTime, reducedMotion);
    }
  }
  if (maxVisY > worldHalf - 45) {
    for (let x = xStart; x <= xEnd; x += bushStep) {
      const h = tileHash(x, worldHalf);
      drawBushClusterNode(ctx, x, worldHalf - 2 + (h % 6), h, pal, ambientTime, reducedMotion);
    }
  }

  // West & East bush seams
  const yStart = Math.max(-worldHalf - 20, Math.floor(minVisY / bushStep) * bushStep);
  const yEnd = Math.min(worldHalf + 20, Math.ceil(maxVisY / bushStep) * bushStep);
  if (minVisX < -worldHalf + 45) {
    for (let y = yStart; y <= yEnd; y += bushStep) {
      const h = tileHash(-worldHalf, y);
      drawBushClusterNode(ctx, -worldHalf + 4 + (h % 6), y, h, pal, ambientTime, reducedMotion);
    }
  }
  if (maxVisX > worldHalf - 45) {
    for (let y = yStart; y <= yEnd; y += bushStep) {
      const h = tileHash(worldHalf, y);
      drawBushClusterNode(ctx, worldHalf - 4 - (h % 6), y, h, pal, ambientTime, reducedMotion);
    }
  }
}

function drawDenseBorderTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  seed: number,
  pal: ForestZonePalette,
  ambientTime: number,
  reducedMotion: boolean,
  isFrontRow: boolean,
  isDeepForest = false
): void {
  const isPine = (seed % 3) === 0;
  const scale = 0.92 + ((seed >>> 8) % 26) * 0.012;
  const sprites = getBorderSprites(pal);
  const wind = sampleMistWind(x, y, ambientTime, seed, reducedMotion);
  const depthScale = isDeepForest ? 0.56 : 1;
  const sway = wind * (isDeepForest ? 1.5 : 2.6);

  if (isFrontRow) {
    ctx.fillStyle = 'rgba(4, 12, 8, 0.45)';
    ctx.beginPath();
    ctx.ellipse(Math.round(x) + sway * 0.7, Math.round(y) + 8, 28 * scale, 13 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (sprites) {
    const img = isPine
      ? isDeepForest
        ? sprites.pineDeep
        : sprites.pineFront
      : isDeepForest
        ? sprites.oakDeep
        : sprites.oakFront;
    const drawW = 128 * scale;
    const drawH = 128 * scale;
    if (reducedMotion || isDeepForest) {
      ctx.drawImage(
        img,
        Math.round(x + sway * 0.4 - 64 * scale),
        Math.round(y - 102 * scale),
        drawW,
        drawH
      );
    } else {
      const swingAngle = wind * (isPine ? 0.042 : 0.036) * depthScale;
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y - 12 * scale));
      ctx.rotate(swingAngle);
      ctx.drawImage(img, -64 * scale, -90 * scale, drawW, drawH);
      ctx.restore();
    }
    return;
  }

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.fillStyle = pal.foliageDeep;
  ctx.beginPath();
  ctx.arc(0, -30 * scale, 32 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ==================== INTERIOR OBSTACLE SHADOWS & SPRITES ====================

export function drawObstacleShadows(
  ctx: CanvasRenderingContext2D,
  obstacles: MapObstacle[],
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  ambientTime = 0,
  reducedMotion = false
): void {
  const halfW = viewW * 0.5 + 100;
  const halfH = viewH * 0.5 + 100;

  ctx.save();
  ctx.fillStyle = 'rgba(5, 12, 9, 0.44)';
  for (let i = 0; i < obstacles.length; i++) {
    const obs = obstacles[i];
    if (
      Math.abs(obs.x - camX) > halfW + obs.cullRadius ||
      Math.abs(obs.y - camY) > halfH + obs.cullRadius
    ) {
      continue;
    }

    if (obs.kind === 'rock') {
      ctx.beginPath();
      ctx.ellipse(
        Math.round(obs.x + 3),
        Math.round(obs.y + obs.radius * 0.42),
        obs.radius * 1.12,
        obs.radius * 0.62,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
    } else if (obs.kind === 'standing_tree') {
      const cr = obs.canopyRadius ?? 38;
      const wind = sampleMistWind(obs.x, obs.y, ambientTime, obs.seed, reducedMotion);
      // Wide dappled canopy shadow cast on the grassy meadow, shifting softly with the swinging crown
      ctx.beginPath();
      ctx.ellipse(
        obs.x + 6 + wind * 3.4,
        obs.y + 8,
        cr * 0.96,
        cr * 0.48,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
    } else {
      const len = (obs.halfLength ?? 48) + obs.radius * 0.75;
      ctx.save();
      ctx.translate(Math.round(obs.x + 4), Math.round(obs.y + obs.radius * 0.58));
      ctx.rotate(obs.angle ?? 0);
      ctx.beginPath();
      ctx.ellipse(0, 0, len + 5, obs.radius * 0.92, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

export function drawMapObstacle(
  ctx: CanvasRenderingContext2D,
  obs: MapObstacle,
  zoneName: string,
  ambientTime: number,
  playerX?: number,
  playerY?: number,
  reducedMotion = false
): void {
  const pal = getForestZonePalette(zoneName);
  const isAstral = zoneName === 'Clareira Astral';
  if (obs.kind === 'rock') {
    drawGbaRock(ctx, obs, pal, isAstral, ambientTime, reducedMotion);
  } else if (obs.kind === 'standing_tree') {
    drawGbaStandingTree(
      ctx,
      obs,
      pal,
      isAstral,
      ambientTime,
      playerX,
      playerY,
      reducedMotion
    );
  } else {
    drawGbaFallenTree(ctx, obs, pal, isAstral, ambientTime, reducedMotion);
  }
}

function drawGbaStandingTree(
  ctx: CanvasRenderingContext2D,
  obs: MapObstacle,
  pal: ForestZonePalette,
  isAstral: boolean,
  ambientTime: number,
  playerX?: number,
  playerY?: number,
  reducedMotion = false
): void {
  const variant = obs.standingVariant ?? 'oak';
  const cr = obs.canopyRadius ?? 38;
  const trunkR = obs.radius;
  const cx = Math.round(obs.x);
  const cy = Math.round(obs.y);
  // Synchronize tree swing with the traveling mist wind wave (keep direction consistent even when flipped)
  const worldWind = sampleMistWind(obs.x, obs.y, ambientTime, obs.seed, reducedMotion);
  const localWind = worldWind * (obs.flip < 0 ? -1 : 1);
  const swingAngle = localWind * (variant === 'pine' ? 0.068 : 0.058);
  const sway = localWind * 2.8;

  // Fade upper canopy gently when the player walks behind the tall tree crown
  const playerBehindCanopy =
    playerX !== undefined &&
    playerY !== undefined &&
    playerY < obs.y + 4 &&
    playerY > obs.y - (cr * 2.1 + 18) &&
    Math.abs(playerX - obs.x) < cr + 16;

  ctx.save();
  ctx.translate(cx, cy);
  if (obs.flip < 0) {
    ctx.scale(-1, 1);
  }

  // 1) Solid grounded trunk + gnarled roots gripping the meadow grass (always 100% opaque!)
  const trunkW = Math.round(trunkR * 1.24);
  const trunkH = variant === 'pine' ? 28 : 34;

  // Swaying grass tufts hugging the roots in the mist breeze
  drawSwayingGrassTuft(ctx, -trunkW - 3, 5, localWind, pal, false);
  drawSwayingGrassTuft(ctx, trunkW + 1, 6, localWind, pal, false);

  // Flared root base + sturdy trunk
  ctx.fillStyle = pal.barkDark;
  ctx.strokeStyle = pal.barkOutline;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-trunkW * 0.55, -trunkH);
  ctx.lineTo(trunkW * 0.55, -trunkH);
  ctx.lineTo(trunkW * 0.65, -4);
  ctx.lineTo(trunkW * 0.98, 6);
  ctx.lineTo(trunkW * 0.35, 9);
  ctx.lineTo(0, 6);
  ctx.lineTo(-trunkW * 0.38, 9);
  ctx.lineTo(-trunkW * 0.96, 6);
  ctx.lineTo(-trunkW * 0.64, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Warm sunlit left bark strip + bark grain lines
  ctx.fillStyle = pal.barkMid;
  ctx.fillRect(-Math.round(trunkW * 0.44), -trunkH + 4, Math.round(trunkW * 0.68), trunkH - 3);
  ctx.fillStyle = pal.barkLight;
  ctx.fillRect(-Math.round(trunkW * 0.4), -trunkH + 5, Math.max(4, Math.round(trunkW * 0.28)), trunkH - 6);
  ctx.fillStyle = pal.barkOutline;
  ctx.fillRect(1, -trunkH + 10, 2, 7);
  ctx.fillRect(-2, -10, 2, 6);

  // Tiny moss patch on root shoulder
  ctx.fillStyle = pal.mossMid;
  ctx.fillRect(-Math.round(trunkW * 0.72), 1, 8, 4);
  ctx.fillStyle = pal.mossLight;
  ctx.fillRect(-Math.round(trunkW * 0.68), 1, 4, 2);

  // 2) Tall leafy canopy with smooth trunk-pivoted sinusoidal wind swing
  ctx.save();
  if (playerBehindCanopy) {
    ctx.globalAlpha = 0.48;
  }
  const canopyPivotY = -trunkH + 8;
  ctx.translate(0, canopyPivotY);
  ctx.rotate(swingAngle);
  ctx.translate(0, -canopyPivotY);

  if (variant === 'pine') {
    const drawPineTier = (
      ty: number,
      tw: number,
      th: number,
      fill: string,
      light: string,
      tierFlex: number
    ) => {
      const s = sway * tierFlex;
      ctx.beginPath();
      ctx.moveTo(s, ty - th);
      ctx.lineTo(tw + s * 0.45, ty);
      ctx.lineTo(tw * 0.52 + s * 0.25, ty + 6);
      ctx.lineTo(s * 0.2, ty + 2);
      ctx.lineTo(-tw * 0.52 + s * 0.25, ty + 6);
      ctx.lineTo(-tw + s * 0.45, ty);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = pal.foliageOutline;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(s, ty - th + 3);
      ctx.lineTo(-tw * 0.74 + s * 0.45, ty - 2);
      ctx.lineTo(tw * 0.08 + s * 0.25, ty - 4);
      ctx.closePath();
      ctx.fillStyle = light;
      ctx.fill();
    };

    drawPineTier(-18, cr * 1.05, 32, pal.pineDark, pal.pineMid, 0.5);
    drawPineTier(-38, cr * 0.84, 30, pal.pineMid, pal.pineLight, 0.85);
    drawPineTier(-57, cr * 0.58, 26, pal.pineLight, pal.foliageHighlight, 1.2);

    // Subtle crisp pixel highlight along pine crest
    ctx.fillStyle = pal.foliageHighlight;
    ctx.fillRect(Math.round(-4 + sway * 1.2), -73, 4, 5);
  } else {
    // Broad multi-lobed oak / ancient_oak GBA canopy
    const cyCrown = -42;
    const isAncient = variant === 'ancient_oak';

    // Outer pixel-crisp dark contour
    ctx.fillStyle = pal.foliageOutline;
    ctx.beginPath();
    ctx.arc(sway, cyCrown - 6, cr * 0.86 + 2.5, 0, Math.PI * 2);
    ctx.arc(-cr * 0.5 + sway * 0.65, cyCrown + 9, cr * 0.58 + 2.5, 0, Math.PI * 2);
    ctx.arc(cr * 0.5 + sway * 0.65, cyCrown + 9, cr * 0.58 + 2.5, 0, Math.PI * 2);
    if (isAncient) {
      ctx.arc(-cr * 0.28 + sway * 0.9, cyCrown - 16, cr * 0.52 + 2, 0, Math.PI * 2);
      ctx.arc(cr * 0.28 + sway * 0.9, cyCrown - 14, cr * 0.48 + 2, 0, Math.PI * 2);
    }
    ctx.fill();

    // Deep shaded lower foliage
    ctx.fillStyle = pal.foliageDeep;
    ctx.beginPath();
    ctx.arc(sway, cyCrown - 6, cr * 0.86, 0, Math.PI * 2);
    ctx.arc(-cr * 0.5 + sway * 0.65, cyCrown + 9, cr * 0.58, 0, Math.PI * 2);
    ctx.arc(cr * 0.5 + sway * 0.65, cyCrown + 9, cr * 0.58, 0, Math.PI * 2);
    ctx.fill();

    // Dark-mid foliage volume
    ctx.fillStyle = pal.foliageDark;
    ctx.beginPath();
    ctx.arc(sway, cyCrown - 10, cr * 0.78, 0, Math.PI * 2);
    ctx.arc(-cr * 0.44 + sway * 0.65, cyCrown + 3, cr * 0.48, 0, Math.PI * 2);
    ctx.arc(cr * 0.44 + sway * 0.65, cyCrown + 3, cr * 0.48, 0, Math.PI * 2);
    ctx.fill();

    // Bright mid canopy clusters
    ctx.fillStyle = pal.foliageMid;
    ctx.beginPath();
    ctx.arc(-4 + sway * 1.1, cyCrown - 14, cr * 0.64, 0, Math.PI * 2);
    ctx.arc(cr * 0.32 + sway * 1.1, cyCrown - 8, cr * 0.4, 0, Math.PI * 2);
    ctx.arc(-cr * 0.34 + sway * 0.85, cyCrown - 2, cr * 0.36, 0, Math.PI * 2);
    ctx.fill();

    // Sunlit upper crown puffs
    ctx.fillStyle = pal.foliageLight;
    ctx.beginPath();
    ctx.arc(-7 + sway * 1.2, cyCrown - 20, cr * 0.42, 0, Math.PI * 2);
    ctx.arc(cr * 0.22 + sway * 1.2, cyCrown - 16, cr * 0.28, 0, Math.PI * 2);
    ctx.fill();

    // Crisp GBA leaf highlights & shadow notches
    ctx.fillStyle = pal.foliageHighlight;
    ctx.fillRect(Math.round(-16 + sway * 1.2), Math.round(cyCrown - cr * 0.68), 10, 4);
    ctx.fillRect(Math.round(-4 + sway * 1.2), Math.round(cyCrown - cr * 0.78), 8, 3);
    ctx.fillRect(Math.round(7 + sway * 1.2), Math.round(cyCrown - cr * 0.56), 6, 3);

    // Subtle hanging foliage leaf notches along underside
    ctx.fillStyle = pal.foliageDeep;
    ctx.fillRect(Math.round(-cr * 0.32 + sway * 0.45), cyCrown + 16, 6, 4);
    ctx.fillRect(Math.round(cr * 0.14 + sway * 0.45), cyCrown + 18, 6, 4);

    // Ancient oak berries / blossoms / starlight specks
    if (isAncient || isAstral) {
      const accentAlpha = isAstral
        ? 0.6 + Math.sin(ambientTime * 3.2 + obs.seed) * 0.35
        : 0.92;
      ctx.save();
      ctx.globalAlpha *= accentAlpha;
      ctx.fillStyle = pal.canopyAccent;
      ctx.fillRect(Math.round(-14 + sway * 1.1), cyCrown - 6, 4, 4);
      ctx.fillRect(Math.round(10 + sway * 1.1), cyCrown - 12, 4, 4);
      ctx.fillRect(Math.round(-2 + sway * 1.1), cyCrown + 4, 4, 4);
      ctx.restore();
    }
  }

  ctx.restore();
  ctx.restore();
}

function drawGbaRock(
  ctx: CanvasRenderingContext2D,
  obs: MapObstacle,
  pal: ForestZonePalette,
  isAstral: boolean,
  ambientTime: number,
  reducedMotion = false
): void {
  const r = obs.radius;
  const cx = Math.round(obs.x);
  const cy = Math.round(obs.y);
  const variant = obs.rockVariant ?? 'boulder';
  const localWind =
    sampleMistWind(obs.x, obs.y, ambientTime, obs.seed, reducedMotion) *
    (obs.flip < 0 ? -1 : 1);

  ctx.save();
  ctx.translate(cx, cy);
  if (obs.flip < 0) {
    ctx.scale(-1, 1);
  }

  // Scattered base pebbles & gently swaying grass tuft beside rock
  drawSwayingGrassTuft(ctx, Math.round(r + 5), Math.round(r * 0.46), localWind, pal, false);
  ctx.fillStyle = pal.rockOutline;
  ctx.fillRect(Math.round(-r - 7), Math.round(r * 0.25), 7, 5);
  ctx.fillRect(Math.round(r + 1), Math.round(r * 0.35), 6, 4);
  ctx.fillStyle = pal.rockMid;
  ctx.fillRect(Math.round(-r - 6), Math.round(r * 0.25 + 1), 5, 3);
  ctx.fillRect(Math.round(r + 2), Math.round(r * 0.35 + 1), 4, 2);

  if (variant === 'mossy_cluster') {
    drawFacetedStonePoly(ctx, r * 0.56, r * 0.08, r * 0.62, pal, false);
    drawFacetedStonePoly(ctx, -r * 0.2, -r * 0.06, r * 0.92, pal, true);
    drawFacetedStonePoly(ctx, -r * 0.62, r * 0.36, r * 0.44, pal, false);
  } else if (variant === 'crag') {
    ctx.beginPath();
    ctx.moveTo(-r * 1.02, r * 0.32);
    ctx.lineTo(-r * 0.88, -r * 0.48);
    ctx.lineTo(-r * 0.28, -r * 1.12);
    ctx.lineTo(r * 0.42, -r * 0.96);
    ctx.lineTo(r * 0.98, -r * 0.28);
    ctx.lineTo(r * 1.04, r * 0.38);
    ctx.lineTo(r * 0.48, r * 0.78);
    ctx.lineTo(-r * 0.52, r * 0.74);
    ctx.closePath();
    ctx.fillStyle = pal.rockDark;
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = pal.rockOutline;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-r * 0.84, r * 0.14);
    ctx.lineTo(-r * 0.74, -r * 0.42);
    ctx.lineTo(-r * 0.24, -r * 0.98);
    ctx.lineTo(r * 0.36, -r * 0.84);
    ctx.lineTo(r * 0.82, -r * 0.22);
    ctx.lineTo(r * 0.52, r * 0.26);
    ctx.lineTo(-r * 0.32, r * 0.32);
    ctx.closePath();
    ctx.fillStyle = pal.rockMid;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-r * 0.66, -r * 0.34);
    ctx.lineTo(-r * 0.24, -r * 0.92);
    ctx.lineTo(r * 0.28, -r * 0.78);
    ctx.lineTo(r * 0.08, -r * 0.26);
    ctx.lineTo(-r * 0.48, -r * 0.08);
    ctx.closePath();
    ctx.fillStyle = pal.rockLight;
    ctx.fill();

    ctx.fillStyle = pal.rockSpec;
    ctx.fillRect(Math.round(-r * 0.3), Math.round(-r * 0.76), 6, 4);
    ctx.fillRect(Math.round(-r * 0.16), Math.round(-r * 0.66), 4, 3);

    ctx.strokeStyle = pal.rockOutline;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(r * 0.12, -r * 0.34);
    ctx.lineTo(r * 0.32, r * 0.06);
    ctx.lineTo(r * 0.18, r * 0.46);
    ctx.stroke();

    ctx.fillStyle = pal.mossDark;
    ctx.fillRect(Math.round(-r * 0.72), Math.round(-r * 0.36), Math.round(r * 0.46), 7);
    ctx.fillStyle = pal.mossMid;
    ctx.fillRect(Math.round(-r * 0.68), Math.round(-r * 0.4), Math.round(r * 0.42), 5);
    ctx.fillStyle = pal.mossLight;
    ctx.fillRect(Math.round(-r * 0.62), Math.round(-r * 0.4), Math.round(r * 0.22), 2);
  } else {
    drawFacetedStonePoly(ctx, 0, -r * 0.04, r * 1.02, pal, true);
  }

  if (isAstral) {
    const twinkle = 0.55 + Math.sin(ambientTime * 3.5 + obs.seed) * 0.4;
    ctx.fillStyle = `rgba(196, 181, 253, ${twinkle.toFixed(2)})`;
    ctx.fillRect(Math.round(-r * 0.18), Math.round(-r * 0.58), 3, 7);
    ctx.fillRect(Math.round(-r * 0.18 - 2), Math.round(-r * 0.58 + 2), 7, 3);
  }

  ctx.restore();
}

function drawFacetedStonePoly(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  r: number,
  pal: ForestZonePalette,
  withMossAndCrack: boolean
): void {
  ctx.save();
  ctx.translate(ox, oy);

  ctx.beginPath();
  ctx.moveTo(-r * 0.98, r * 0.18);
  ctx.lineTo(-r * 0.88, -r * 0.44);
  ctx.lineTo(-r * 0.38, -r * 0.88);
  ctx.lineTo(r * 0.36, -r * 0.86);
  ctx.lineTo(r * 0.9, -r * 0.36);
  ctx.lineTo(r * 0.98, r * 0.24);
  ctx.lineTo(r * 0.62, r * 0.66);
  ctx.lineTo(-r * 0.56, r * 0.68);
  ctx.closePath();
  ctx.fillStyle = pal.rockDark;
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = pal.rockOutline;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-r * 0.82, r * 0.06);
  ctx.lineTo(-r * 0.74, -r * 0.4);
  ctx.lineTo(-r * 0.34, -r * 0.76);
  ctx.lineTo(r * 0.32, -r * 0.74);
  ctx.lineTo(r * 0.76, -r * 0.3);
  ctx.lineTo(r * 0.62, r * 0.22);
  ctx.lineTo(-r * 0.38, r * 0.28);
  ctx.closePath();
  ctx.fillStyle = pal.rockMid;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-r * 0.66, -r * 0.28);
  ctx.lineTo(-r * 0.32, -r * 0.68);
  ctx.lineTo(r * 0.22, -r * 0.64);
  ctx.lineTo(r * 0.36, -r * 0.28);
  ctx.lineTo(-r * 0.2, -r * 0.12);
  ctx.closePath();
  ctx.fillStyle = pal.rockLight;
  ctx.fill();

  ctx.fillStyle = pal.rockSpec;
  ctx.fillRect(Math.round(-r * 0.36), Math.round(-r * 0.58), Math.max(4, Math.round(r * 0.28)), 3);
  ctx.fillRect(Math.round(-r * 0.46), Math.round(-r * 0.44), Math.max(3, Math.round(r * 0.16)), 3);

  if (withMossAndCrack) {
    ctx.strokeStyle = pal.rockOutline;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(r * 0.24, -r * 0.22);
    ctx.lineTo(r * 0.44, r * 0.12);
    ctx.lineTo(r * 0.26, r * 0.4);
    ctx.stroke();

    ctx.fillStyle = pal.mossDark;
    ctx.fillRect(Math.round(-r * 0.14), Math.round(-r * 0.8), Math.round(r * 0.64), 7);
    ctx.fillRect(Math.round(r * 0.08), Math.round(-r * 0.62), Math.round(r * 0.44), 5);
    ctx.fillStyle = pal.mossMid;
    ctx.fillRect(Math.round(-r * 0.1), Math.round(-r * 0.82), Math.round(r * 0.56), 5);
    ctx.fillStyle = pal.mossLight;
    ctx.fillRect(Math.round(-r * 0.04), Math.round(-r * 0.82), Math.round(r * 0.28), 2);
  }

  ctx.restore();
}

function drawGbaFallenTree(
  ctx: CanvasRenderingContext2D,
  obs: MapObstacle,
  pal: ForestZonePalette,
  isAstral: boolean,
  ambientTime: number,
  reducedMotion = false
): void {
  const halfLen = obs.halfLength ?? 48;
  const r = obs.radius;
  const variant = obs.fallenVariant ?? 'mossy_oak';
  const trunkW = halfLen * 2;
  const trunkH = r * 1.72;
  const halfH = trunkH * 0.5;
  const sprigSway = sampleMistWind(obs.x, obs.y, ambientTime, obs.seed, reducedMotion) * 1.9;

  ctx.save();
  ctx.translate(Math.round(obs.x), Math.round(obs.y));
  ctx.rotate(obs.angle ?? 0);
  if (obs.flip < 0) {
    ctx.scale(-1, 1);
  }

  // Fallen leaves & grass tucked beside the log
  ctx.fillStyle = pal.mossDark;
  ctx.fillRect(Math.round(-halfLen * 0.65), Math.round(halfH - 1), 9, 5);
  ctx.fillRect(Math.round(halfLen * 0.28), Math.round(-halfH - 5), 10, 5);
  ctx.fillStyle = pal.mossLight;
  ctx.fillRect(Math.round(-halfLen * 0.62), Math.round(halfH), 5, 3);
  ctx.fillRect(Math.round(halfLen * 0.32), Math.round(-halfH - 4), 5, 3);

  // Torn root flare on left end (-halfLen)
  ctx.fillStyle = pal.barkDark;
  ctx.strokeStyle = pal.barkOutline;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-halfLen + 4, -halfH);
  ctx.lineTo(-halfLen - 12, -halfH - 7);
  ctx.lineTo(-halfLen - 6, -halfH * 0.35);
  ctx.lineTo(-halfLen - 16, 1);
  ctx.lineTo(-halfLen - 7, halfH * 0.45);
  ctx.lineTo(-halfLen - 13, halfH + 8);
  ctx.lineTo(-halfLen + 5, halfH);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = pal.barkLight;
  ctx.fillRect(Math.round(-halfLen - 9), Math.round(-halfH - 4), 7, 3);
  ctx.fillRect(Math.round(-halfLen - 11), -1, 8, 3);

  // Snapped branch stubs with gently swaying foliage sprig
  if (variant === 'branchy_trunk' || variant === 'mossy_oak') {
    ctx.fillStyle = pal.barkMid;
    ctx.strokeStyle = pal.barkOutline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6, -halfH + 2);
    ctx.lineTo(6, -halfH - 12);
    ctx.lineTo(14, -halfH - 10);
    ctx.lineTo(7, -halfH + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pal.mossDark;
    ctx.fillRect(Math.round(8 + sprigSway), Math.round(-halfH - 15), 10, 6);
    ctx.fillStyle = pal.mossLight;
    ctx.fillRect(Math.round(10 + sprigSway), Math.round(-halfH - 14), 6, 3);
  }
  if (variant === 'branchy_trunk') {
    ctx.fillStyle = pal.barkDark;
    ctx.strokeStyle = pal.barkOutline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-halfLen * 0.32, halfH - 2);
    ctx.lineTo(-halfLen * 0.24, halfH + 10);
    ctx.lineTo(-halfLen * 0.14, halfH + 8);
    ctx.lineTo(-halfLen * 0.18, halfH - 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Main wooden fallen trunk body
  ctx.fillStyle = pal.barkDark;
  ctx.strokeStyle = pal.barkOutline;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-halfLen, -halfH, trunkW, trunkH, 5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = pal.barkMid;
  ctx.fillRect(
    Math.round(-halfLen + 2),
    Math.round(-halfH + 2),
    Math.round(trunkW - 6),
    Math.round(trunkH * 0.64)
  );

  ctx.fillStyle = pal.barkLight;
  ctx.fillRect(
    Math.round(-halfLen + 3),
    Math.round(-halfH + 3),
    Math.round(trunkW - 8),
    Math.max(4, Math.round(trunkH * 0.24))
  );

  // Bark grain grooves & knot
  ctx.fillStyle = pal.barkDark;
  const grooveSteps = 5;
  for (let g = 0; g < grooveSteps; g++) {
    const gx = -halfLen + 10 + (g * (trunkW - 22)) / grooveSteps;
    const gy = g % 2 === 0 ? -halfH * 0.22 : halfH * 0.25;
    ctx.fillRect(Math.round(gx), Math.round(gy), 13, 2);
  }
  ctx.fillStyle = pal.barkOutline;
  ctx.fillRect(Math.round(-halfLen * 0.18), -2, 7, 5);
  ctx.fillStyle = pal.barkLight;
  ctx.fillRect(Math.round(-halfLen * 0.18 + 1), -1, 5, 3);

  // Cut / hollow cross-section on right end (+halfLen)
  ctx.fillStyle = pal.barkOutline;
  ctx.beginPath();
  ctx.ellipse(halfLen - 2, 0, 7.5, halfH - 0.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (variant === 'hollow_log') {
    ctx.fillStyle = pal.heartDark;
    ctx.beginPath();
    ctx.ellipse(halfLen - 2, 0, 5.5, halfH - 2.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0A0D10';
    ctx.beginPath();
    ctx.ellipse(halfLen - 1.5, 0.5, 3.6, halfH - 5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = pal.heartDark;
    ctx.beginPath();
    ctx.ellipse(halfLen - 2, 0, 5.8, halfH - 2.2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = pal.heartLight;
    ctx.beginPath();
    ctx.ellipse(halfLen - 2, 0, 4.1, halfH - 4.4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = pal.heartDark;
    ctx.fillRect(Math.round(halfLen - 3), -2, 2, 4);
  }

  // Lush moss cushions along upper bark
  ctx.fillStyle = pal.mossDark;
  ctx.fillRect(Math.round(-halfLen * 0.58), Math.round(-halfH - 1), 24, 7);
  ctx.fillRect(Math.round(halfLen * 0.14), Math.round(-halfH - 1), 18, 6);
  ctx.fillStyle = pal.mossMid;
  ctx.fillRect(Math.round(-halfLen * 0.55), Math.round(-halfH - 2), 20, 5);
  ctx.fillRect(Math.round(halfLen * 0.17), Math.round(-halfH - 2), 14, 4);
  ctx.fillStyle = pal.mossLight;
  ctx.fillRect(Math.round(-halfLen * 0.5), Math.round(-halfH - 2), 10, 2);
  ctx.fillRect(Math.round(halfLen * 0.2), Math.round(-halfH - 2), 6, 2);

  // Tiny GBA pixel mushrooms sprouting on the log
  const drawMushroom = (mx: number, my: number, scale: number) => {
    const stemW = Math.max(2, Math.round(3 * scale));
    const stemH = Math.max(3, Math.round(4 * scale));
    const capW = Math.max(6, Math.round(8 * scale));
    const capH = Math.max(4, Math.round(5 * scale));
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(
      mx - Math.floor(capW / 2) - 1,
      my - stemH - capH - 1,
      capW + 2,
      capH + stemH + 2
    );
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(mx - Math.floor(stemW / 2), my - stemH, stemW, stemH);
    ctx.fillStyle = pal.fungusCap;
    ctx.fillRect(mx - Math.floor(capW / 2), my - stemH - capH, capW, capH);
    ctx.fillStyle = pal.fungusSpot;
    ctx.fillRect(mx - Math.floor(capW / 2) + 1, my - stemH - capH + 1, 2, 2);
    if (capW >= 7) {
      ctx.fillRect(mx + 1, my - stemH - capH + 2, 2, 1);
    }
  };

  if (isAstral) {
    const glow = 0.28 + Math.sin(ambientTime * 3.8 + obs.seed) * 0.15;
    ctx.fillStyle = `rgba(56, 189, 248, ${glow.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(Math.round(-halfLen * 0.42), Math.round(-halfH - 4), 10, 0, Math.PI * 2);
    ctx.fill();
  }
  drawMushroom(Math.round(-halfLen * 0.42), Math.round(-halfH + 1), 1);
  drawMushroom(Math.round(-halfLen * 0.42 + 8), Math.round(-halfH + 2), 0.72);

  ctx.restore();
}
