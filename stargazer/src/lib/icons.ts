/* eslint-disable @typescript-eslint/no-var-requires */
import { FO4_UI_ICONS, getFo4MarkerUrl } from 'src/lib/fo4Icons';

const normalizeForMatch = (value: string): string => {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
};

const SIGHTING_MARKER_PATTERNS: ReadonlyArray<[RegExp, string]> = [
  [/(radio|sinal|frequencia|torre|transmiss|antena)/, 'radio-signal'],
  [/(radia|tempestad|acida|nevoeiro|cratera|epicentro|atomo)/, 'radiation'],
  [/(caravana|comboio|estrada|viatura|corvega|vertibird)/, 'vehicle'],
  [/(assentamento|vila|enclave|colono|acampamento)/, 'settlement'],
  [/(emboscada|saqueador|raider|conflito|batalha)/, 'raider-camp'],
  [/(refugio|vault|bunker|abrigo)/, 'vault'],
];

const PLANET_MARKER_PATTERNS: ReadonlyArray<[RegExp, string]> = [
  [/(vault|refugio)/, 'vault'],
  [/(metro|tunel|subterraneo|mta)/, 'metro'],
  [/(assentamento|vila|enclave|comunidade)/, 'settlement'],
  [/(fabrica|usina|refinaria|industrial)/, 'factory'],
  [/(base militar|exercito|posto avancado|forte|castelo)/, 'military-base'],
  [/(hospital|clinica|medic|laboratorio)/, 'hospital'],
  [/(escola|universidade|biblioteca)/, 'school'],
  [/(supermercado|mercado|loja|entreposto)/, 'market'],
  [/(ferrovia|trilho|doca|estaleiro|porto|cais)/, 'railway'],
  [/(rodovia|viaduto|ponte|comboio)/, 'highway'],
  [/(pantano|alagada|brejo|lago|agua|ocean)/, 'swamp'],
  [/(floresta|mata|selva|jungle|vital)/, 'forest'],
  [/(museu|monumento|historico|capitolio)/, 'museum'],
  [/(torre de radio|antena|satelite|radar)/, 'radio-tower'],
  [/(red rocket|oficina|posto)/, 'red-rocket'],
  [/(parque|praca|cemiterio|grave)/, 'cemetery'],
  [/(fazenda|celeiro|plantacao|homestead)/, 'farm'],
  [/(bunker|casamata|silo)/, 'bunker'],
  [/(suburbio|residencial|apartamento)/, 'suburb'],
  [/(radia|mar reluzente|cratera|tainted|furnace|desolacao)/, 'radiation'],
  [/(caverna|pedreira|rocky|desert|ice)/, 'cave'],
];

const CREATURE_PATTERNS: ReadonlyArray<[RegExp, string]> = [
  [/(starfish|estrela[- ]do[- ]mar)/, 'starfish'],
  [/(jellyfish|agua[- ]viva|medusa)/, 'jellyfish'],
  [/(amoeba|ameba)/, 'amoeba'],
  [/(amorphous|amorf|elemental)/, 'amorphous'],
  [/(avian|aviari|\bave\b|alado|alada)/, 'avian'],
  [/(beast|besta|fera|mamifer|cao|lobo)/, 'beast'],
  [/(crustacean|crustace|carapaca|concha)/, 'crustacean'],
  [/(fish|peixe)/, 'fish'],
  [/(humanoid|humanoide|bipede|ghoul|carnical|infectad)/, 'humanoid'],
  [/(insectoid|insetoide|exoesquelet|inseto)/, 'insectoid'],
  [/(lizard|lagarto|reptil)/, 'lizard'],
  [/(octopoid|octopoide|tentacul|polvo)/, 'octopoid'],
  [/(plant|planta|fungo|esporo)/, 'plant'],
  [/\b(ray|arraia|raia)\b/, 'ray'],
  [/(snake|serpente|cobra|enguia)/, 'snake'],
  [/(spider|aranha|aracnide|teia)/, 'spider'],
  [/(worm|verme|lesma|larva)/, 'worm'],
];

const ASSET_LOCAL_ICONS: Record<string, string> = {
  // Command & Support Vehicles
  starship: 'mdi-truck',
  flagship: 'mdi-ferry',
  'sailing ship': 'mdi-sail-boat',
  "captain's boat": 'mdi-sail-boat',
  'captains boat': 'mdi-sail-boat',
  'diving bell': 'mdi-submarine',
  'flying machine': 'mdi-airplane',
  longboat: 'mdi-rowing',
  exosuit: 'mdi-robot-industrial',
  hoverbike: 'mdi-motorbike',
  rover: 'mdi-car-estate',
  skiff: 'mdi-ferry',
  shuttle: 'mdi-van-utility',
  'service pod': 'mdi-wrench',
  'snub fighter': 'mdi-airplane',
  overlander: 'mdi-compass',

  // Modules
  'armored prow': 'mdi-shield-check',
  'chase guns': 'mdi-crosshairs',
  'harpoon cannon': 'mdi-anchor',
  'improved gunnery': 'mdi-ammunition',
  'improved hold': 'mdi-package-variant-closed',
  'improved lookout': 'mdi-binoculars',
  'improved sick bay': 'mdi-medical-bag',
  'ironclad hull': 'mdi-shield',
  'lucky figurehead': 'mdi-clover',
  'rigged for speed': 'mdi-speedometer',
  'submersible mode': 'mdi-submarine',
  'engine upgrade': 'mdi-engine',
  'expanded hold': 'mdi-package-variant-closed',
  'heavy cannons': 'mdi-ammunition',
  medbay: 'mdi-medical-bag',
  'missile array': 'mdi-rocket-launch',
  'reinforced hull': 'mdi-shield-check',
  'research lab': 'mdi-microscope',
  'sensor array': 'mdi-radar',
  'stealth tech': 'mdi-eye-off',
  'vehicle bay': 'mdi-garage',
  workshop: 'mdi-hammer-wrench',
  shields: 'mdi-shield-star',
  grappler: 'mdi-hook',
  'internal refit': 'mdi-cog',
  overseer: 'mdi-cctv',
  'gilded adornments': 'mdi-crown',
  'improved armory': 'mdi-pistol',
  'improved galley': 'mdi-silverware-fork-knife',
  'map room': 'mdi-map',
  'trophy vault': 'mdi-trophy',

  // Companions
  albatross: 'mdi-bird',
  'chattering skull': 'mdi-skull',
  dolphin: 'mdi-dolphin',
  dragon: 'mdi-fire',
  'jungle cat': 'mdi-cat',
  monkey: 'mdi-paw',
  parrot: 'mdi-bird',
  rat: 'mdi-rodent',
  'the kraken': 'mdi-octopus',
  'combat bot': 'mdi-robot-angry',
  'protocol bot': 'mdi-robot-happy',
  'survey bot': 'mdi-drone',
  'utility bot': 'mdi-robot',
  sidekick: 'mdi-account-heart',
  banshee: 'mdi-bird',
  glowcat: 'mdi-cat',
  rockhorn: 'mdi-cow',
  sprite: 'mdi-sparkles',
  symbiote: 'mdi-virus',
  voidglider: 'mdi-bat',

  // Paths & Deeds
  cannoneer: 'mdi-bomb',
  harpooner: 'mdi-anchor',
  musician: 'mdi-music',
  musketeer: 'mdi-crosshairs',
  peddler: 'mdi-scale-balance',
  pistoleer: 'mdi-pistol',
  scattershot: 'mdi-bullseye-arrow',
  scholar: 'mdi-book-open-page-variant',
  shipwright: 'mdi-hammer-wrench',
  spy: 'mdi-incognito',
  waterborn: 'mdi-waves',
  windbinder: 'mdi-weather-windy',
  'old salt': 'mdi-anchor',
  ace: 'mdi-steering',
  archer: 'mdi-bullseye-arrow',
  armored: 'mdi-shield',
  artist: 'mdi-palette',
  augmented: 'mdi-chip',
  bannersworn: 'mdi-flag',
  blademaster: 'mdi-sword',
  'bounty hunter': 'mdi-target-account',
  brawler: 'mdi-boxing-glove',
  construct: 'mdi-robot',
  courier: 'mdi-run-fast',
  'crew commander': 'mdi-account-group',
  cutthroat: 'mdi-knife-military',
  demolitionist: 'mdi-bomb',
  devotant: 'mdi-fire',
  diplomat: 'mdi-handshake',
  duelist: 'mdi-fencing',
  empath: 'mdi-head-heart',
  explorer: 'mdi-compass-rose',
  fated: 'mdi-star-four-points',
  firebrand: 'mdi-fire',
  fugitive: 'mdi-account-alert',
  gearhead: 'mdi-cog-outline',
  gunner: 'mdi-target',
  gunslinger: 'mdi-pistol',
  haunted: 'mdi-ghost',
  healer: 'mdi-hospital-box',
  infiltrator: 'mdi-ninja',
  jinx: 'mdi-clover',
  kinetic: 'mdi-lightning-bolt',
  leader: 'mdi-account-tie',
  looper: 'mdi-history',
  'lore hunter': 'mdi-book-open-page-variant',
  loyalist: 'mdi-shield-account',
  mercenary: 'mdi-cash-multiple',
  naturalist: 'mdi-leaf',
  navigator: 'mdi-map-marker-path',
  necromancer: 'mdi-skull',
  outcast: 'mdi-account-off',
  'pirate captain': 'mdi-pirate',
  scavenger: 'mdi-sack',
  scoundrel: 'mdi-cards-playing-outline',
  seer: 'mdi-eye',
  shade: 'mdi-incognito',
  shapechanger: 'mdi-paw',
  slayer: 'mdi-axe',
  sleuth: 'mdi-magnify',
  sniper: 'mdi-crosshairs',
  socialite: 'mdi-glass-cocktail',
  sorcerer: 'mdi-auto-fix',
  swashbuckler: 'mdi-sword-cross',
  tech: 'mdi-laptop',
  trader: 'mdi-scale-balance',
  urchin: 'mdi-run-fast',
  vestige: 'mdi-timer-sand',
  veteran: 'mdi-medal',
  voidborn: 'mdi-orbit',
  'weapon master': 'mdi-sword-cross',
  bonded: 'mdi-link-variant',
  cohort: 'mdi-account-supervisor',
  damned: 'mdi-fire',
  'fleet commander': 'mdi-ferry',
  homesteader: 'mdi-home-city',
  marked: 'mdi-bookmark-outline',
  oathbreaker: 'mdi-link-variant-off',
  revenant: 'mdi-skull-outline',
  survivor: 'mdi-heart-pulse',
  undead: 'mdi-ghost',
  vanguard: 'mdi-shield-half-full',
};

const matchFirst = (value: string, patterns: ReadonlyArray<[RegExp, string]>): string | null => {
  const normalized = normalizeForMatch(value);
  for (const [pattern, key] of patterns) {
    if (pattern.test(normalized)) {
      return key;
    }
  }
  return null;
};

export const icon = {
  d10: (): string => {
    return require('../assets/dice/d10.svg') as string;
  },

  player: (): string => {
    return FO4_UI_ICONS['marker/player'];
  },

  powerArmor: (): string => {
    return FO4_UI_ICONS['marker/power-armor'];
  },

  marker: (markerId: string, discovered = true): string => {
    return getFo4MarkerUrl(markerId, discovered) || FO4_UI_ICONS['marker/quest'];
  },

  sighting: (name: string): string => {
    const key = matchFirst(name || '', SIGHTING_MARKER_PATTERNS) || 'radio-signal';
    return getFo4MarkerUrl(key, true) || FO4_UI_ICONS['marker/radio-signal'];
  },

  star: (type: string): string => {
    const key = /(radio|tempestad|acida|rad|epicentro)/i.test(type || '') ? 'radiation' : 'monument';
    return getFo4MarkerUrl(key, true) || FO4_UI_ICONS['marker/radiation'];
  },

  stars: (): string => {
    return FO4_UI_ICONS['marker/radiation'];
  },

  planet: (typeOrName: string): string => {
    const key = matchFirst(typeOrName || '', PLANET_MARKER_PATTERNS) || 'city-ruins';
    return getFo4MarkerUrl(key, true) || FO4_UI_ICONS['marker/settlement'];
  },

  settlement: (): string => {
    return FO4_UI_ICONS['marker/settlement'];
  },

  starship: (): string => {
    return getFo4MarkerUrl('vehicle', true) || FO4_UI_ICONS['marker/bos'];
  },

  derelict: (): string => {
    return getFo4MarkerUrl('factory', true) || FO4_UI_ICONS['marker/bunker'];
  },

  vault: (): string => {
    return FO4_UI_ICONS['marker/vault'];
  },

  creature: (form: string): string => {
    const key = matchFirst(form || '', CREATURE_PATTERNS);
    return key
      ? (require(`../assets/life/${key}.svg`) as string)
      : (getFo4MarkerUrl('cave', true) || FO4_UI_ICONS['marker/radiation']);
  },

  npc: (): string => {
    return getFo4MarkerUrl('cabin', true) || FO4_UI_ICONS['marker/settlement'];
  },

  asset: (name: string, isCustom = false): string => {
    const norm = normalizeForMatch(name.trim());
    const localIcon = ASSET_LOCAL_ICONS[norm] || ASSET_LOCAL_ICONS[name.trim().toLowerCase()];
    if (localIcon) {
      return localIcon;
    }
    if (isCustom || /custom|personalizad/i.test(name)) {
      return 'mdi-crosshairs-question';
    }
    return 'mdi-card-bulleted-outline';
  },
};
