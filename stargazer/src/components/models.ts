import { IOracle } from 'dataforged';

// Enum ID sets
export enum ERegion {
  Terminus = 'Terminus',
  Outlands = 'Outlands',
  Expanse = 'Expanse',
}

export enum ESighting {
  StellarObject = 'Stellar Object',
  Planet = 'Planet',
  Settlement = 'Settlement',
  Starship = 'Starship',
  Derelict = 'Derelict',
  Vault = 'Precursor Vault',
  Creature = 'Creature',
  DescFoc = 'Descriptor + Focus',
  DFMineral = 'Debris field: Mineral asteroids',
  DFFrozen = 'Debris field: Frozen asteroids',
  DFCrystal = 'Debris field: Crystalline asteroids',
  DFBoneyard = 'Debris field: Creature boneyard',
  DFMetal = 'Debris field: Metallic wreckage',
  Asteroid = 'Large rogue asteroid',
  Comet = 'Comet with a tail of ionized gas',
  EStorm = 'Fiery energy storm',
  MStorm = 'Chaotic meteoroid storm',
  Wave = 'Turbulent gravitational wave',
  Cloud = 'Dense nebula cloud',
  R2 = 'Roll twice',
  R3 = 'Roll three times',
}

export enum ELocTheme {
  Chaotic = 'Chaotic',
  Fortified = 'Fortified',
  Haunted = 'Haunted',
  Infested = 'Infested',
  Inhabited = 'Inhabited',
  Ruined = 'Ruined',
  Sacred = 'Sacred',
  Mechanical = 'Mechanical',
}

export enum ECoreCombo {
  ActTheme = 'Action + Theme',
  DescFoc = 'Descriptor + Focus',
}

export interface ISelectOpt {
  label: string | number;
  value: string | number;
}

// Config
export type AppLocale = 'en-US' | 'pt-BR';

export const SUPPORTED_LOCALES: readonly AppLocale[] = ['en-US', 'pt-BR'];

export function isAppLocale(value: unknown): value is AppLocale {
  return value === 'en-US' || value === 'pt-BR';
}

export interface IIndexItem {
  name: string;
  id: string;
}

export interface IThemeConfig {
  preset: string;
  primary: string;
  secondary: string;
  dark: string;
  card: string;
  text: string;
  hazard?: string;
}

export interface IRegionConfig {
  id: string;
  name: string;
  baseRegion: ERegion;
  locked?: boolean;
}

export type WeirdnessMode = 'desligado' | 'sombrio' | 'padrao' | 'wild-wasteland' | 'anomalo';

export interface IConfig {
  id: number;
  current: string;
  sector: number;
  index: IIndexItem[];
  edit: boolean;
  saving?: boolean;
  journalTab?: boolean;
  skipBoot?: boolean;
  wealthTrack?: boolean;
  crtMode?: boolean;
  weirdnessMode?: WeirdnessMode;
  locale?: AppLocale;
  theme?: IThemeConfig;
  regions?: IRegionConfig[];
  map: {
    height: number;
    width: number;
    hexSize: number;
    animations: boolean;
    starfield: boolean;
    topoGrid?: boolean;
    showLabels?: boolean;
    defaultPassage?: boolean;
    filters?: ESectorOpts[];
  };
}

export interface ICustomOracle extends IOracle {
  Dice?: string;
}

// Stats and Tracks
export interface IStats {
  edge: number;
  heart: number;
  iron: number;
  shadow: number;
  wits: number;
}

export interface IMomentum extends ITrack {
  reset: number;
}

export interface ITrack {
  value: number;
  max: number;
  min: number;
}

export interface ITracks {
  health: ITrack;
  spirit: ITrack;
  supply: ITrack;
  momentum: IMomentum;
}

export enum EAtO {
  AlmostCertain = 'Almost Certain',
  Likely = 'Likely',
  FiftyFifty = 'Fifty-fifty',
  Unlikely = 'Unlikely',
  SmallChance = 'Small Chance',
  NoRoll = 'No Roll',
}

export interface IClock {
  id: string;
  name: string;
  segments: number;
  filled: number;
  advance: EAtO;
  roll: number;
  complete?: boolean;
}

// Conditions and debilities
export interface IImpact {
  name: string;
  marked: boolean;
}

export interface IImpacts {
  [index: string]: IImpact[];
}

// Progress Tracks
export interface IDiff {
  label: string;
  mark: number;
  harm: number;
}

export interface IProgressTrack {
  name: string;
  difficulty: number;
  boxes: number[];
  clocks: string[];
  notes?: string;
}

export interface ILegacyBox {
  ticks: number;
  xp: boolean[];
}

export interface ILegacyTrack {
  plus10: boolean;
  boxes: ILegacyBox[];
}

export type ScrapTag = 'mecanica' | 'eletronica' | 'quimica';

export interface IContaminationTrack {
  difficulty: 1 | 2 | 3 | 4 | 5;
  boxes: number[];
  blocks: number;
  protectedSteps?: 0 | 2 | 3;
  notes?: string;
}

export interface IScrapEntry {
  id: string;
  name: string;
  value: 1 | 2 | 3 | 4 | 5;
  spent: number;
  divisible: boolean;
  tag?: ScrapTag;
}

export interface IScrapLedger {
  upkeep: number;
  entries: IScrapEntry[];
  cappedBuyUsed?: boolean;
  detailedMode?: boolean;
}

export interface IChemState {
  combatChemActive: boolean;
  activeStat?: keyof IStats;
  stimpaks?: number;
  radAways?: number;
  radXs?: number;
}

export type FactionStanding = -2 | -1 | 0 | 1 | 2;

export interface IWealthTrack {
  difficulty: number;
  boxes: number[];
  plus10: boolean;
  extraBoxes: number[];
  notes?: string;
}

// Assets
export interface ISGAssetInput {
  label: string;
  originalLabel?: string;
  text: string;
}

export interface ISGAssetItem {
  text: string;
  rawText?: string;
  originalText?: string;
  originalRawText?: string;
  name?: string;
  originalName?: string;
  marked: boolean;
  input?: ISGAssetInput;
}

export interface ISGAsset {
  id?: string;
  instanceId?: string;
  dfId?: string;
  assetTypeId?: string;
  sourceTitle?: string;
  icon?: string;
  customIcon?: string;
  title: string;
  originalTitle?: string;
  customTypeLabel?: string;
  subtitle?: string;
  originalSubtitle?: string;
  rawSubtitle?: string;
  input?: ISGAssetInput;
  additionalInputs?: ISGAssetInput[];
  type: string;
  items: ISGAssetItem[];
  track?: ITrack;
  trackLabel?: string;
  originalTrackLabel?: string;
  cursed?: boolean;
  battered?: boolean;
  wrecked?: boolean;
  // Flags opcionais preservadas para retrocompatibilidade de saves antigos
  recommended?: boolean;
}

// Character
export interface ICharacter {
  name: string;
  pronouns: string;
  callsign: string;
  characteristics: string;
  location: string;
  locationSector?: number;
  stats: IStats;
  tracks: ITracks;
  impacts: IImpacts;
  legacies: {
    quests: ILegacyTrack;
    bonds: ILegacyTrack;
    discoveries: ILegacyTrack;
  };
  vows: IProgressTrack[];
  wealth?: IWealthTrack;
  contamination?: IContaminationTrack;
  scrapLedger?: IScrapLedger;
  chems?: IChemState;
  clocks: IClock[];
  gear: string;
  assets: ISGAsset[];
}

// Journal
export interface IJournalEntry {
  title: string;
  content: string;
  pinned?: boolean;
}

// Truths
export interface ITruths {
  [index: string]: string;
}

// Stars
export interface IStar {
  name: string;
  description: string;
}

// Space sightings
export interface ISighting {
  name: string;
  notes: string;
}

// SearchResults as follows:
// [sector][cell][objectType]number[] <- object indices
export interface ISearchResults {
  [index: number]: {
    [index: string]: {
      [index: string]: number[];
    };
  };
}

// Sectors

export enum ECellStatus {
  Empty = 'empty',
  Passage = 'passage',
  Location = 'location',
}

export enum ESectorItem {
  Star = 'Star',
  Planet = 'Planet',
  Settlement = 'Settlement',
  Ship = 'Ship',
  Person = 'Person',
  Creature = 'Creature',
  Derelict = 'Derelict',
  Vault = 'Vault',
  Sighting = 'Sighting',
}

export enum ESectorOpts { // values need to match the keys in ISectorCell
  Stars = 'stars',
  Planets = 'planets',
  Settlements = 'settlements',
  Ships = 'ships',
  NPCs = 'npcs',
  Creatures = 'creatures',
  Derelicts = 'derelicts',
  Vaults = 'vaults',
  Sightings = 'sightings',
}

export interface ICellHook {
  id: string;
  title: string;
  description: string;
  convertedToVow?: boolean;
}

export interface ISectorCell {
  id: string;
  stat: ECellStatus;
  name: string;
  factions: string[];
  notes: string;
  stars: IStar[];
  planets: IPlanet[];
  settlements: ISettlement[];
  derelicts: IDerelict[]; // Deep space derelicts
  ships: IStarship[];
  npcs: INPC[];
  creatures: ICreature[];
  vaults: IVault[];
  sightings: ISighting[];
  hooks?: ICellHook[];
  markerId?: string;
  markerDiscovered?: boolean;
  powerArmor?: boolean;
  zoneOverride?: ERegion;
}

export interface ISector {
  name: string;
  region: ERegion | string;
  control: string;
  cells: { [index: string]: ISectorCell };
  notes: string;
}

// Factions
export interface IFaction {
  id: string;
  name: string;
  type: string;
  influence: string;
  leadership?: string;
  sphere: string;
  projects: string;
  relationships: string;
  quirks: string;
  rumors: string;
  notes: string;
  colour: string;
  standing?: FactionStanding;
}

// Relationships (Connections & Specialists)
export interface IRelationship {
  id: string;
  name: string;
  location: string;
  role: string;
  role2: string;
  bond: boolean;
  specialist: boolean;
  track: IProgressTrack;
  notes: string;
  sourceNpcRef?: {
    sector: number;
    cell: string;
    npcIndex?: number;
  };
}

// Campaign
export type TensionClockMode = 'manual' | 'onFailOrWeak' | 'rollEachAction';

export interface ICombatTensionClock {
  id: string;
  name: string;
  segments: 4 | 6;
  filled: number;
  mode: TensionClockMode;
}

export interface ICombatFoe {
  name: string;
  rank: number;
  disposition?: string;
  notes?: string;
}

export interface ITransientConditions {
  dying?: boolean;
  unconscious?: boolean;
  reeling?: boolean;
}

export interface ICombatState {
  inControl: boolean;
  objectives: IProgressTrack[];
  tensionClocks?: ICombatTensionClock[];
  foes?: ICombatFoe[];
  notes?: string;
  transientConditions?: ITransientConditions;
}

export interface ICampaign {
  id: string;
  name: string;
  character: ICharacter;
  progressTracks: IProgressTrack[];
  journal: IJournalEntry[];
  truths?: ITruths;
  sectors: ISector[];
  factions: IFaction[];
  relationships?: IRelationship[];
  combat?: ICombatState;
  weirdnessMode?: WeirdnessMode;
  nightTime?: boolean;
}

// NPCs
export interface INPC {
  name: string;
  pronouns?: string;
  image?: string;
  callsign: string;
  firstLook: string;
  disposition: string;
  role: string;
  goal: string;
  aspect: string;
  track: IProgressTrack;
  connection: boolean;
  bond: boolean;
  notes: string;
}

// Planets
export enum EPClass {
  Desert = 'Desert',
  Furnace = 'Furnace',
  Grave = 'Grave',
  Ice = 'Ice',
  Jovian = 'Jovian',
  Jungle = 'Jungle',
  Ocean = 'Ocean',
  Rocky = 'Rocky',
  Shattered = 'Shattered',
  Tainted = 'Tainted',
  Vital = 'Vital',
}

export interface IPlanet {
  type: EPClass;
  name: string;
  description: string;
  atmosphere: string;
  settlements: string;
  observed: string;
  feature: string;
  life: string;
  diversity?: string;
  biomes?: string;
  notes: string;
}

// Settlements
export enum ESLocation {
  Planetside = 'Planetside',
  Orbital = 'Orbital',
  Space = 'Deep Space',
}

export enum ESettPop {
  Few = 'Few',
  Dozens = 'Dozens',
  Hundreds = 'Hundreds',
  Thousands = 'Thousands',
  TensOfThou = 'Tens of thousands',
}

export interface ISettlement {
  name: string;
  location: ESLocation;
  population: string;
  firstLook: string;
  initialContact: string;
  authority: string;
  projects: string;
  trouble: string;
  notes: string;
}

// Starships
export interface IStarship {
  name: string;
  class: string;
  fleet: string;
  initialContact: string;
  firstLook: string;
  mission: string;
  notes: string;
  factionId?: string;
}

// Derelicts
export enum EDerelictZone {
  Access = 'Access',
  Community = 'Community',
  Engineering = 'Engineering',
  Living = 'Living',
  Medical = 'Medical',
  Operations = 'Operations',
  Production = 'Production',
  Research = 'Research',
}

export enum EDerelictType {
  Starship = 'Starship',
  Settlement = 'Settlement',
}

export interface IDerelict {
  name: string;
  location: ESLocation;
  type: EDerelictType;
  condition: string;
  outerFirstLook: string;
  innerFirstLook: string;
  currentZone: EDerelictZone;
  explore: {
    area: string;
    feature: string;
    peril: string;
    opportunity: string;
  };
  notes: string;
}

// Creatures
export enum EEnv {
  Space = 'Space',
  Interior = 'Interior',
  Land = 'Land',
  Liquid = 'Liquid',
  Air = 'Air',
}

export interface ICreature {
  name: string;
  environment: EEnv;
  scale: string;
  form: string;
  firstLook: string;
  behaviour: string;
  aspect: string;
  notes: string;
}

// Vaults
export enum EVault {
  Planet = 'Precursor Vault (planetside)',
  Orbital = 'Precursor Vault (orbital)',
}

export interface IVaultArea {
  feature: string;
  peril: string;
  opportunity: string;
}

export interface IVault {
  name: string;
  location: ESLocation;
  scale: string;
  form: string;
  shape: string;
  material: string;
  outerFirstLook: string;
  innerFirstLook: string;
  purpose: string;
  interior: IVaultArea;
  sanctum: IVaultArea;
  notes: string;
}

// Rolls
export interface IRollData {
  action: {
    die: number;
    score: number;
    color: string;
  };
  challenge: {
    die1: {
      roll: number;
      color: string;
    };
    die2: {
      roll: number;
      color: string;
    };
    match: boolean;
  };
  progress: boolean;
  result: string;
}

export interface IFaq {
  question: string;
  answer: string;
}
