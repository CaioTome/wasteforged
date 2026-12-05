/* eslint-disable @typescript-eslint/no-var-requires */

const normalizeForMatch = (value: string): string => {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
};

const VALID_PLANET_TYPES = new Set([
  'Desert',
  'Furnace',
  'Grave',
  'Ice',
  'Jovian',
  'Jungle',
  'Ocean',
  'Rocky',
  'Shattered',
  'Tainted',
  'Vital',
]);

const SIGHTING_PATTERNS: ReadonlyArray<[RegExp, string]> = [
  [/(debris|detrito|destro[cs]o|sucata|bloqueio)/, 'debris'],
  [/(asteroid|asteroide|cratera)/, 'asteroid'],
  [/(comet|cometa)/, 'comet'],
  [/(meteor|meteoro)/, 'meteor'],
  [/(nebula|nebulosa|nuvem|esporo)/, 'nebula'],
  [/(wave|onda|sinal|radio|torre)/, 'wave'],
  [/(storm|tempestade|acida|radioativ)/, 'storm'],
];

const STAR_PATTERNS: ReadonlyArray<[RegExp, string]> = [
  [/(red|vermelh)/, 'red'],
  [/(orange|laranja)/, 'orange'],
  [/(yellow|amarel)/, 'yellow'],
  [/(blue|azul)/, 'blue'],
  [/(young|jovem)/, 'young'],
  [/(white|branc)/, 'white'],
  [/(corrupted|corrompid)/, 'corrupted'],
  [/(neutron)/, 'neutron'],
  [/(two|binary|duas|binari)/, 'two'],
  [/(black|negr)/, 'black'],
  [/(artificial)/, 'artificial'],
  [/(unstable|instavel)/, 'unstable'],
  [/(hypergiant|hipergigante)/, 'hypergiant'],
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

const WASTEFORGED_ASSET_ICONS: Record<string, string> = {
  'morador de vault': 'mdi-bunker',
  'ghoul': 'mdi-radioactive',
  'mutante adaptado': 'mdi-dna',
  'v.a.t.s.': 'mdi-crosshairs-gps',
  'armamento pesado': 'mdi-rocket-launch',
  'stealth boy': 'mdi-incognito',
  'quimico do ermo': 'mdi-flask',
  'devoto da contaminacao': 'mdi-atom',
  'bionico de sucata': 'mdi-arm-flex',
  'voz do ermo': 'mdi-radio-tower',
  'power armor': 'mdi-shield-account',
  'cao do ermo': 'mdi-dog-side',
  'domador de mutantes': 'mdi-paw',
  'arco de descontaminacao': 'mdi-biohazard',
  'bancada de armeiro': 'mdi-wrench',
  'lider de assentamento': 'mdi-home-group',
};

const ASSET_LOCAL_ICONS: Record<string, string> = {
  // Command & Support Vehicles
  starship: 'mdi-truck-cargo-container',
  exosuit: 'mdi-robot-industrial',
  hoverbike: 'mdi-motorbike',
  rover: 'mdi-car-estate',
  skiff: 'mdi-ferry',
  shuttle: 'mdi-van-utility',
  'service pod': 'mdi-wrench-clock',
  'snub fighter': 'mdi-airplane',
  overlander: 'mdi-compass',

  // Modules
  'engine upgrade': 'mdi-engine',
  'expanded hold': 'mdi-package-variant-closed',
  'heavy cannons': 'mdi-ammunition',
  medbay: 'mdi-medical-bag',
  'missile array': 'mdi-missile',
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
  ace: 'mdi-steering',
  archer: 'mdi-bow-arrow',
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
  devotant: 'mdi-candelabra',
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
  kinetic: 'mdi-hand-wave',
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
  slayer: 'mdi-axe-battle',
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
  marked: 'mdi-scarf',
  oathbreaker: 'mdi-link-variant-off',
  revenant: 'mdi-skull-outline',
  survivor: 'mdi-heart-pulse',
  undead: 'mdi-ghost',
  vanguard: 'mdi-shield-half-full',
};

const TRUTH_ICONS: Record<string, string> = {
  // 13 Verdades do Ermo (Wasteforged)
  'como era antes': 'mdi-city-variant',
  'o que aconteceu': 'mdi-nuke',
  'perigos e estado do mundo': 'mdi-biohazard',
  refugios: 'mdi-shield-home',
  tecnologia: 'mdi-memory',
  governos: 'mdi-bank',
  religiao: 'mdi-atom-variant',
  'fauna e flora': 'mdi-sprout',
  civilizacoes: 'mdi-home-group',
  'magia e sobrenatural': 'mdi-auto-fix',
  militar: 'mdi-tank',
  recursos: 'mdi-water-pump',
  bizarrices: 'mdi-radioactive',
  // Starforged fallback
  cataclysm: 'mdi-nuke',
  exodus: 'mdi-rocket-launch',
  communities: 'mdi-home-group',
  iron: 'mdi-anvil',
  laws: 'mdi-gavel',
  religion: 'mdi-candelabra',
  magic: 'mdi-auto-fix',
  'communication and data': 'mdi-radio-tower',
  medicine: 'mdi-medical-bag',
  'artificial intelligence': 'mdi-robot',
  war: 'mdi-sword-cross',
  lifeforms: 'mdi-paw',
  precursors: 'mdi-pillar',
  horrors: 'mdi-skull',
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
    return require('../assets/wasteland/player-pin.svg') as string;
  },

  sighting: (name: string): string => {
    const key = matchFirst(name, SIGHTING_PATTERNS);
    return key
      ? (require(`../assets/space/${key}.svg`) as string)
      : (require('../assets/space/star.svg') as string);
  },

  star: (type: string): string => {
    const key = matchFirst(type, STAR_PATTERNS);
    return key
      ? (require(`../assets/stars/${key}.png`) as string)
      : (require('../assets/space/star-sattelites.svg') as string);
  },

  stars: (): string => {
    return require('../assets/space/stars.svg') as string;
  },

  planet: (type: string): string => {
    const safeType = VALID_PLANET_TYPES.has(type) ? type : 'Rocky';
    return require(`../assets/planets/${safeType}-01.webp`) as string;
  },

  settlement: (): string => {
    return require('../assets/space/settlement.svg') as string;
  },

  starship: (): string => {
    return require('../assets/space/spaceship.svg') as string;
  },

  derelict: (): string => {
    return require('../assets/space/derelict.svg') as string;
  },

  vault: (): string => {
    return require('../assets/space/vault.svg') as string;
  },

  creature: (form: string): string => {
    const key = matchFirst(form, CREATURE_PATTERNS);
    return key
      ? (require(`../assets/life/${key}.svg`) as string)
      : (require('../assets/life/floating-tentacles.svg') as string);
  },

  npc: (): string => {
    return require('../assets/life/character.svg') as string;
  },

  asset: (name: string, isCustom = false): string => {
    const norm = normalizeForMatch(name.trim());
    for (const [prefix, iconName] of Object.entries(WASTEFORGED_ASSET_ICONS)) {
      if (norm.startsWith(prefix) || norm.includes(prefix)) {
        return iconName;
      }
    }
    const localIcon = ASSET_LOCAL_ICONS[norm] || ASSET_LOCAL_ICONS[name.trim().toLowerCase()];
    if (localIcon) {
      return localIcon;
    }
    if (isCustom || /custom|personalizad/i.test(name)) {
      return 'mdi-crosshairs-question';
    }
    return 'mdi-card-bulleted-outline';
  },

  truth: (name: string): string => {
    const norm = normalizeForMatch(name.trim());
    return TRUTH_ICONS[norm] || 'mdi-book-open-variant';
  },
};
