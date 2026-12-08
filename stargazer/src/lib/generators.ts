import { v4 as uuid } from 'uuid';
import {
  EDerelictType,
  EDerelictZone,
  EEnv,
  EPClass,
  ERegion,
  ESLocation,
  ESettPop,
  ICellHook,
  ICreature,
  IDerelict,
  IFaction,
  INPC,
  IPlanet,
  IRelationship,
  ISettlement,
  ISighting,
  IStar,
  IStarship,
  IVault,
} from 'src/components/models';
import { getActiveLocale } from 'src/lib/dataforged';
import {
  FO4_CARAVAN_NAMES,
  FO4_CARAVAN_TYPES,
  FO4_CLIMATE_CONDITIONS,
  FO4_COMMON_MISSIONS,
  FO4_VAULT_EXPERIMENTS,
  rollFo4CommonEnemy,
  rollFo4HumanFaction,
  rollFo4Place,
  rollFo4Table,
  rollFo4WastelandEvent,
} from 'src/lib/fallout4Oracles';
import * as oracle from 'src/lib/oracles';
import { d } from 'src/lib/roll';
import { resolveTag } from 'src/lib/structures';
import { NewProgressTrack } from 'src/lib/tracks';

const cleanOracleLabel = (raw: string): string => {
  return raw.replace(/⏵/g, '').replace(/\s+/g, ' ').trim();
};

const TERRESTRIAL_PLANET_CLASSES: EPClass[] = [
  EPClass.Desert,
  EPClass.Furnace,
  EPClass.Grave,
  EPClass.Ice,
  EPClass.Jungle,
  EPClass.Ocean,
  EPClass.Rocky,
  EPClass.Tainted,
  EPClass.Vital,
];
const TERRESTRIAL_ENVS: EEnv[] = [EEnv.Land, EEnv.Interior, EEnv.Liquid, EEnv.Air];
const VALID_LOCATIONS = new Set<string>(Object.values(ESLocation));
const VALID_DERELICT_ZONES = new Set<string>(Object.values(EDerelictZone));

const pickRandom = <T>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];

const normalizeRegion = (region?: ERegion | string): ERegion => {
  if (region === ERegion.Outlands || region === ERegion.Expanse || region === ERegion.Terminus) {
    return region;
  }
  return ERegion.Terminus;
};

export const appendCommaValue = (existing: string | undefined, addition: string): string => {
  const next = addition.trim();
  if (!next) return existing || '';
  const prev = (existing || '').trim();
  return prev ? `${prev}, ${next}` : next;
};

// --- Factions & Relationships ---

export const generateFactionName = (): string => {
  const aff = cleanOracleLabel(oracle.roll('Starforged/Oracles/Factions/Affiliation'));
  const leg = cleanOracleLabel(oracle.roll('Starforged/Oracles/Factions/Legacy'));
  const idn = cleanOracleLabel(oracle.roll('Starforged/Oracles/Factions/Identity'));
  const roll = d(100);
  const isPt = getActiveLocale() === 'pt-BR';

  if (roll <= 40) {
    return isPt ? `${aff} ${leg}` : `${leg} ${aff}`;
  }
  if (roll <= 55) {
    return isPt ? `${idn} ${leg}` : `${leg} ${idn}`;
  }
  if (roll <= 70) {
    return isPt ? `${idn} de ${aff} ${leg}` : `${idn} of the ${leg} ${aff}`;
  }
  return isPt ? `${aff} de ${idn} ${leg}` : `${aff} of the ${leg} ${idn}`;
};

export const resolveFactionSphereTarget = (typeValue: string): string => {
  const normalized = typeValue.trim().toLowerCase();
  if (normalized) {
    const opts = oracle.valuesDetailed('Starforged/Oracles/Factions/Type');
    const match = opts.find(
      (o) => o.label.toLowerCase() === normalized || o.canonical.toLowerCase() === normalized
    );
    if (match?.linkTarget) {
      return match.linkTarget;
    }
  }
  if (/guild|guilda/i.test(normalized)) return 'Starforged/Oracles/Factions/Guild';
  if (/fringe|marginal|margem/i.test(normalized)) return 'Starforged/Oracles/Factions/Fringe_Group';
  return 'Starforged/Oracles/Factions/Dominion';
};

export const isDominionType = (typeValue: string): boolean => {
  return resolveFactionSphereTarget(typeValue) === 'Starforged/Oracles/Factions/Dominion';
};

export const generateFaction = (colour = 'red'): IFaction => {
  const typeRoll = oracle.rollDetailed('Starforged/Oracles/Factions/Type');
  const typeLabel = cleanOracleLabel(typeRoll.result);
  const sphereTarget = typeRoll.linkTarget || resolveFactionSphereTarget(typeLabel);
  const dominion = sphereTarget === 'Starforged/Oracles/Factions/Dominion';
  const isPt = getActiveLocale() === 'pt-BR';
  const enclaveProject = isPt
    ? `${cleanOracleLabel(oracle.roll('Starforged/Oracles/Factions/Projects'))} (${resolveTag('[ashes-inspired/enclaves-e-crises#crises-imediatas-do-enclave]').text})`
    : cleanOracleLabel(oracle.roll('Starforged/Oracles/Factions/Projects'));
  const leaderText = dominion
    ? isPt
      ? `${cleanOracleLabel(oracle.roll('Starforged/Oracles/Factions/Leadership'))} — ${resolveTag('[ashes-inspired/enclaves-e-crises#lideranca-local]').text}`
      : cleanOracleLabel(oracle.roll('Starforged/Oracles/Factions/Leadership'))
    : '';

  return {
    id: uuid(),
    name: generateFactionName(),
    type: typeLabel,
    influence: cleanOracleLabel(oracle.roll('Starforged/Oracles/Factions/Influence')),
    leadership: leaderText,
    sphere: cleanOracleLabel(oracle.roll(sphereTarget)),
    projects: enclaveProject,
    relationships: cleanOracleLabel(oracle.roll('Starforged/Oracles/Factions/Relationships')),
    quirks: cleanOracleLabel(oracle.roll('Starforged/Oracles/Factions/Quirks')),
    rumors: cleanOracleLabel(oracle.roll('Starforged/Oracles/Factions/Rumors')),
    notes: '',
    colour,
    standing: 0,
  };
};

export type FactionFieldKey =
  | 'name'
  | 'type'
  | 'influence'
  | 'leadership'
  | 'sphere'
  | 'projects'
  | 'relationships'
  | 'quirks'
  | 'rumors';

export const rerollFactionField = (faction: IFaction, field: FactionFieldKey, append = false): void => {
  switch (field) {
    case 'name':
      faction.name = generateFactionName();
      break;
    case 'type': {
      const typeRoll = oracle.rollDetailed('Starforged/Oracles/Factions/Type');
      faction.type = cleanOracleLabel(typeRoll.result);
      const target = typeRoll.linkTarget || resolveFactionSphereTarget(faction.type);
      faction.sphere = cleanOracleLabel(oracle.roll(target));
      if (target === 'Starforged/Oracles/Factions/Dominion') {
        faction.leadership = cleanOracleLabel(oracle.roll('Starforged/Oracles/Factions/Leadership'));
      } else {
        faction.leadership = '';
      }
      break;
    }
    case 'influence':
      faction.influence = cleanOracleLabel(oracle.roll('Starforged/Oracles/Factions/Influence'));
      break;
    case 'leadership':
      faction.leadership = cleanOracleLabel(oracle.roll('Starforged/Oracles/Factions/Leadership'));
      break;
    case 'sphere': {
      const target = resolveFactionSphereTarget(faction.type);
      const rolled = cleanOracleLabel(oracle.roll(target));
      faction.sphere = append ? appendCommaValue(faction.sphere, rolled) : rolled;
      break;
    }
    case 'projects': {
      const rolled = cleanOracleLabel(oracle.roll('Starforged/Oracles/Factions/Projects'));
      faction.projects = append ? appendCommaValue(faction.projects, rolled) : rolled;
      break;
    }
    case 'relationships': {
      const rolled = cleanOracleLabel(oracle.roll('Starforged/Oracles/Factions/Relationships'));
      faction.relationships = append ? appendCommaValue(faction.relationships, rolled) : rolled;
      break;
    }
    case 'quirks': {
      const rolled = cleanOracleLabel(oracle.roll('Starforged/Oracles/Factions/Quirks'));
      faction.quirks = append ? appendCommaValue(faction.quirks, rolled) : rolled;
      break;
    }
    case 'rumors': {
      const rolled = cleanOracleLabel(oracle.roll('Starforged/Oracles/Factions/Rumors'));
      faction.rumors = append ? appendCommaValue(faction.rumors, rolled) : rolled;
      break;
    }
  }
};

export const generateRelationship = (): IRelationship => {
  const given = cleanOracleLabel(oracle.roll('Starforged/Oracles/Characters/Name/Given_Name'));
  const family = cleanOracleLabel(oracle.roll('Starforged/Oracles/Characters/Name/Family_Name'));
  const role = cleanOracleLabel(oracle.roll('Starforged/Oracles/Characters/Role'));
  const disposition = cleanOracleLabel(oracle.roll('Starforged/Oracles/Characters/Disposition'));
  const goal = cleanOracleLabel(oracle.roll('Starforged/Oracles/Characters/Goal'));
  const track = NewProgressTrack();
  track.name = `${given} ${family}`.trim();

  return {
    id: uuid(),
    name: `${given} ${family}`.trim(),
    location: '',
    role,
    role2: '',
    bond: false,
    specialist: false,
    track,
    notes: `${disposition} — ${goal}`,
  };
};

// --- Sector & POI Generators (Fallout 4 / Commonwealth) ---

export const generateStar = (): IStar => {
  const climate = pickRandom(FO4_CLIMATE_CONDITIONS);
  const parts = climate.split('(');
  return {
    name: parts[0].trim(),
    description: climate,
  };
};

export const generatePlanet = (region?: ERegion | string, forcedClass?: EPClass): IPlanet => {
  const reg = normalizeRegion(region);
  const place = rollFo4Place();
  const pClass =
    forcedClass && forcedClass !== EPClass.Jovian && forcedClass !== EPClass.Shattered
      ? forcedClass
      : pickRandom(TERRESTRIAL_PLANET_CLASSES);
  const base = `Starforged/Oracles/Planets/${pClass}`;
  const isVital = pClass === EPClass.Vital;

  return {
    type: pClass,
    name: place.text,
    description: oracle.description(base),
    atmosphere: cleanOracleLabel(oracle.roll(`${base}/Atmosphere`)),
    settlements: cleanOracleLabel(oracle.roll(`${base}/Settlements/${reg}`)),
    observed: cleanOracleLabel(oracle.roll(`${base}/Feature`)),
    feature: cleanOracleLabel(oracle.roll(`${base}/Feature`)),
    life: cleanOracleLabel(oracle.roll(`${base}/Life`)),
    diversity: isVital ? cleanOracleLabel(oracle.roll(`${base}/Diversity`)) : '',
    biomes: isVital ? cleanOracleLabel(oracle.roll(`${base}/Biomes`)) : '',
    notes: '',
  };
};

export const generateSettlement = (region?: ERegion | string, forcedLocation?: ESLocation): ISettlement => {
  const reg = normalizeRegion(region);
  let location = forcedLocation;
  if (!location) {
    const locRoll = oracle.rollDetailed('Starforged/Oracles/Settlements/Location');
    const cand = cleanOracleLabel(locRoll.canonical);
    location = VALID_LOCATIONS.has(cand) ? (cand as ESLocation) : ESLocation.Planetside;
  }
  const popRoll = oracle.rollDetailed(`Starforged/Oracles/Settlements/Population/${reg}`);
  const popResult = cleanOracleLabel(popRoll.result);
  const popCanon = cleanOracleLabel(popRoll.canonical);
  const population = popResult || (Object.values(ESettPop).includes(popCanon as ESettPop) ? popCanon : ESettPop.Dozens);

  return {
    name: cleanOracleLabel(oracle.roll('Starforged/Oracles/Settlements/Name')),
    location,
    population,
    firstLook: cleanOracleLabel(oracle.roll('Starforged/Oracles/Settlements/First_Look')),
    initialContact: cleanOracleLabel(oracle.roll('Starforged/Oracles/Settlements/Initial_Contact')),
    authority: cleanOracleLabel(oracle.roll('Starforged/Oracles/Settlements/Authority')),
    projects: cleanOracleLabel(oracle.roll('Starforged/Oracles/Settlements/Projects')),
    trouble: cleanOracleLabel(oracle.roll('Starforged/Oracles/Settlements/Trouble')),
    notes: '',
  };
};

export const generateNPC = (): INPC => {
  const given = cleanOracleLabel(oracle.roll('Starforged/Oracles/Characters/Name/Given_Name'));
  const family = cleanOracleLabel(oracle.roll('Starforged/Oracles/Characters/Name/Family_Name'));
  const name = `${given} ${family}`.trim();
  const track = NewProgressTrack();
  track.name = name;

  return {
    name,
    pronouns: '',
    callsign: cleanOracleLabel(oracle.roll('Starforged/Oracles/Characters/Name/Callsign')),
    firstLook: cleanOracleLabel(oracle.roll('Starforged/Oracles/Characters/First_Look')),
    disposition: cleanOracleLabel(oracle.roll('Starforged/Oracles/Characters/Disposition')),
    role: cleanOracleLabel(oracle.roll('Starforged/Oracles/Characters/Role')),
    goal: cleanOracleLabel(oracle.roll('Starforged/Oracles/Characters/Goal')),
    aspect: cleanOracleLabel(oracle.roll('Starforged/Oracles/Characters/Revealed_Aspect')),
    track,
    connection: true,
    bond: false,
    notes: '',
  };
};

export const generateStarship = (region?: ERegion | string): IStarship => {
  const reg = normalizeRegion(region);
  const fac = rollFo4HumanFaction(true);
  const mission = rollFo4Table(FO4_COMMON_MISSIONS);
  return {
    name: pickRandom(FO4_CARAVAN_NAMES),
    class: pickRandom(FO4_CARAVAN_TYPES),
    fleet: fac.text,
    factionId: '',
    initialContact: cleanOracleLabel(oracle.roll('Starforged/Oracles/Starships/Initial_Contact')),
    firstLook: cleanOracleLabel(oracle.roll('Starforged/Oracles/Starships/First_Look')),
    mission: `${mission.text} (${cleanOracleLabel(oracle.roll(`Starforged/Oracles/Starships/Mission/${reg}`))})`,
    notes: '',
  };
};

export const generateDerelict = (): IDerelict => {
  const location = ESLocation.Planetside;
  const type = EDerelictType.Settlement;

  const zoneRoll = oracle.rollDetailed(`Starforged/Oracles/Derelicts/Zones/${type}`);
  const zoneTail = zoneRoll.linkTarget.split('/').pop() || 'Access';
  const currentZone = VALID_DERELICT_ZONES.has(zoneTail) ? (zoneTail as EDerelictZone) : EDerelictZone.Access;
  const zoneCat = `Starforged/Oracles/Derelicts/${currentZone}`;

  const outerFirstLook = cleanOracleLabel(oracle.roll('Starforged/Oracles/Derelicts/Outer_First_Look'));
  const condition = cleanOracleLabel(oracle.roll('Starforged/Oracles/Derelicts/Condition'));
  const place = rollFo4Place();

  return {
    name: `${place.text} (${outerFirstLook})`,
    location,
    type,
    condition,
    outerFirstLook,
    innerFirstLook: cleanOracleLabel(oracle.roll('Starforged/Oracles/Derelicts/Inner_First_Look')),
    currentZone,
    explore: {
      area: cleanOracleLabel(oracle.roll(`${zoneCat}/Area`)),
      feature: cleanOracleLabel(oracle.roll(`${zoneCat}/Feature`)),
      peril: cleanOracleLabel(oracle.roll(`${zoneCat}/Peril`)),
      opportunity: cleanOracleLabel(oracle.roll(`${zoneCat}/Opportunity`)),
    },
    notes: '',
  };
};

export const generateVault = (): IVault => {
  const vaultNum = d(120);
  const experiment = pickRandom(FO4_VAULT_EXPERIMENTS);
  const form = cleanOracleLabel(oracle.roll('Starforged/Oracles/Vaults/Form'));
  const material = cleanOracleLabel(oracle.roll('Starforged/Oracles/Vaults/Material'));

  return {
    name: `Vault ${vaultNum}`,
    location: ESLocation.Planetside,
    scale: cleanOracleLabel(oracle.roll('Starforged/Oracles/Vaults/Scale')),
    form,
    shape: cleanOracleLabel(oracle.roll('Starforged/Oracles/Vaults/Shape')),
    material,
    outerFirstLook: cleanOracleLabel(oracle.roll('Starforged/Oracles/Vaults/Outer_First_Look')),
    innerFirstLook: cleanOracleLabel(oracle.roll('Starforged/Oracles/Vaults/Interior/First_Look')),
    purpose: experiment,
    interior: {
      feature: cleanOracleLabel(oracle.roll('Starforged/Oracles/Vaults/Interior/Feature')),
      peril: cleanOracleLabel(oracle.roll('Starforged/Oracles/Vaults/Interior/Peril')),
      opportunity: cleanOracleLabel(oracle.roll('Starforged/Oracles/Vaults/Interior/Opportunity')),
    },
    sanctum: {
      feature: cleanOracleLabel(oracle.roll('Starforged/Oracles/Vaults/Sanctum/Feature')),
      peril: cleanOracleLabel(oracle.roll('Starforged/Oracles/Vaults/Sanctum/Peril')),
      opportunity: cleanOracleLabel(oracle.roll('Starforged/Oracles/Vaults/Sanctum/Opportunity')),
    },
    notes: '',
  };
};

export const generateCreature = (): ICreature => {
  const enemy = rollFo4CommonEnemy();
  const environment = pickRandom(TERRESTRIAL_ENVS);
  const scale = cleanOracleLabel(oracle.roll('Starforged/Oracles/Creatures/Scale'));
  const form = cleanOracleLabel(oracle.roll(`Starforged/Oracles/Creatures/Basic_Form/${environment}`));
  const firstLook = cleanOracleLabel(oracle.roll('Starforged/Oracles/Creatures/First_Look'));

  return {
    name: enemy.text,
    environment,
    scale,
    form,
    firstLook,
    behaviour: cleanOracleLabel(oracle.roll('Starforged/Oracles/Creatures/Encountered_Behavior')),
    aspect: cleanOracleLabel(oracle.roll('Starforged/Oracles/Creatures/Revealed_Aspect')),
    notes: enemy.chain ? enemy.chain.join(' · ') : '',
  };
};

export const generateSighting = (region?: ERegion | string): ISighting => {
  normalizeRegion(region);
  const ev = rollFo4WastelandEvent();
  return {
    name: ev.text,
    notes: ev.chain ? ev.chain.join('\n') : '',
  };
};

export const generateMissionHook = (region?: ERegion | string): ICellHook => {
  normalizeRegion(region);
  const mission = rollFo4Table(FO4_COMMON_MISSIONS);
  const fac = rollFo4HumanFaction(true);
  const place = rollFo4Place();
  const complication = cleanOracleLabel(oracle.roll('Starforged/Oracles/Misc/Story_Complication'));

  return {
    id: uuid(),
    title: `${mission.text} — ${place.text}`,
    description: `${fac.text} · ${complication}`,
    convertedToVow: false,
  };
};

export interface IGeneratedStarSystem {
  star: IStar;
  planet: IPlanet;
  settlement?: ISettlement;
  ship?: IStarship;
  derelict?: IDerelict;
  vault?: IVault;
  sighting?: ISighting;
  npc: INPC;
  hook: ICellHook;
  markerId?: string;
}

export const generateStarSystem = (region?: ERegion | string): IGeneratedStarSystem => {
  const reg = normalizeRegion(region);
  const star = generateStar();
  const place = rollFo4Place();
  const planet = generatePlanet(reg);
  planet.name = place.text;
  const npc = generateNPC();
  const hook = generateMissionHook(reg);

  if (getActiveLocale() === 'pt-BR') {
    const biome = resolveTag('[ironsworn-base/biomas-planetside#classe]').text;
    const peril = resolveTag('[ashes-inspired/lugares-tags-e-ruinas#perigos-ambientais-no-local]').text;
    planet.description = `${place.text} (${biome})`;
    planet.feature = peril;
    if (reg === ERegion.Expanse) {
      const weird = resolveTag('[ironsworn-base/bizarrices-cursed-die]').text;
      planet.notes = `☢ Zona Irradiada: ${weird}`;
    }
  }

  const roll = d(100);
  const out: IGeneratedStarSystem = { star, planet, npc, hook, markerId: place.markerId };

  if (reg === ERegion.Terminus) {
    if (roll <= 50) out.settlement = generateSettlement(reg);
    else if (roll <= 75) out.ship = generateStarship(reg);
    else if (roll <= 90) out.derelict = generateDerelict();
    else out.sighting = generateSighting(reg);
  } else if (reg === ERegion.Outlands) {
    if (roll <= 35) out.settlement = generateSettlement(reg);
    else if (roll <= 60) out.derelict = generateDerelict();
    else if (roll <= 80) out.vault = generateVault();
    else out.sighting = generateSighting(reg);
  } else {
    if (roll <= 15) out.settlement = generateSettlement(reg);
    else if (roll <= 45) out.derelict = generateDerelict();
    else if (roll <= 75) out.vault = generateVault();
    else out.sighting = generateSighting(reg);
  }

  return out;
};
