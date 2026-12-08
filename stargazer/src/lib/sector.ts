import {
  EPClass,
  ERegion,
  ESLocation,
  ESettPop,
  INPC,
  IPlanet,
  ISector,
  ISectorCell,
  ISettlement,
  IStar,
  IStarship,
  ICreature,
  EEnv,
  IDerelict,
  EDerelictType,
  EDerelictZone,
  IVault,
  ECellStatus,
  ESectorOpts,
  ISighting,
} from 'src/components/models';

import { translateKey } from 'src/i18n';
import { getFo4MarkerUrl } from 'src/lib/fo4Icons';
import { rollSectorName } from './names';
import { NewProgressTrack } from './tracks';

export const NewNPC = (): INPC => {
  return {
    name: '',
    pronouns: '',
    callsign: '',
    firstLook: '',
    disposition: '',
    role: '',
    goal: '',
    aspect: '',
    track: NewProgressTrack(),
    connection: true,
    bond: false,
    notes: '',
  };
};

export const NewDerelict = (loc?: ESLocation, type?: EDerelictType): IDerelict => {
  return {
    name: '',
    location: loc ? loc : ESLocation.Planetside,
    type: type ? type : EDerelictType.Settlement,
    condition: '',
    outerFirstLook: '',
    innerFirstLook: '',
    currentZone: EDerelictZone.Access,
    explore: {
      area: '',
      feature: '',
      peril: '',
      opportunity: '',
    },
    notes: '',
  };
};

export const NewCreature = (env?: EEnv): ICreature => {
  return {
    name: translateKey('sector.defaults.newCreature'),
    environment: env ? env : EEnv.Land,
    scale: '',
    form: '',
    firstLook: '',
    behaviour: '',
    aspect: '',
    notes: '',
  };
};

export const NewVault = (loc?: ESLocation): IVault => {
  return {
    name: translateKey('sector.defaults.newVault'),
    location: loc ? loc : ESLocation.Planetside,
    scale: '',
    form: '',
    shape: '',
    material: '',
    outerFirstLook: '',
    innerFirstLook: '',
    purpose: '',
    interior: {
      feature: '',
      peril: '',
      opportunity: '',
    },
    sanctum: {
      feature: '',
      peril: '',
      opportunity: '',
    },
    notes: '',
  };
};

export const NewCell = (id: string, name?: string): ISectorCell => {
  return {
    id: id,
    stat: ECellStatus.Empty,
    name: name ? name : id,
    factions: [],
    notes: '',
    stars: [],
    planets: [],
    settlements: [],
    derelicts: [],
    ships: [],
    npcs: [],
    creatures: [],
    vaults: [],
    sightings: [],
    hooks: [],
    markerId: '',
    markerDiscovered: true,
    powerArmor: false,
  };
};

const normalizeMarkerQuery = (value: string): string => {
  return (value || '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
};

const CELL_PLACE_MARKER_RULES: ReadonlyArray<[RegExp, string]> = [
  [/(vault|refugio)/, 'vault'],
  [/(metro|tunel|mta)/, 'metro'],
  [/(red rocket|oficina|posto)/, 'red-rocket'],
  [/(hospital|clinica|medic|laboratorio)/, 'hospital'],
  [/(escola|universidade|biblioteca)/, 'school'],
  [/(base militar|exercito|posto avancado|forte|castelo)/, 'military-base'],
  [/(irmandade|brotherhood|bos)/, 'bos'],
  [/(minutemen)/, 'minutemen'],
  [/(ferrovia|railroad)/, 'railroad'],
  [/(instituto|institute)/, 'institute'],
  [/(saqueador|raider)/, 'raider-camp'],
  [/(fabrica|usina|refinaria|industrial)/, 'factory'],
  [/(supermercado|mercado|loja|entreposto)/, 'market'],
  [/(torre de radio|antena|transmiss|sinal de radio)/, 'radio-tower'],
  [/(rodovia|viaduto|ponte)/, 'highway'],
  [/(pantano|alagada|brejo)/, 'swamp'],
  [/(floresta|mata|selva)/, 'forest'],
  [/(museu|monumento|historico|capitolio)/, 'museum'],
  [/(fazenda|celeiro|plantacao)/, 'farm'],
  [/(bunker|abrigo subterraneo|casamata)/, 'bunker'],
  [/(radia|mar reluzente|cratera|tempestade)/, 'radiation'],
  [/(caverna|covil|pedreira)/, 'cave'],
  [/(suburbio|ruina|predio)/, 'suburb'],
  [/(parque|praca|cemiterio)/, 'cemetery'],
  [/(vertibird|aeroporto|aviao)/, 'airport'],
  [/(caravana|comboio|corvega|veiculo)/, 'vehicle'],
];

export const inferCellMarkerId = (c: ISectorCell): string => {
  if (c.markerId && getFo4MarkerUrl(c.markerId, true)) {
    return c.markerId;
  }
  if (c.vaults.length > 0) return 'vault';
  if (c.settlements.length > 0) return 'settlement';

  const textBag = normalizeMarkerQuery(
    [
      c.name,
      c.planets[0]?.name,
      c.planets[0]?.description,
      c.derelicts[0]?.name,
      c.ships[0]?.name,
      c.ships[0]?.class,
      c.sightings[0]?.name,
      c.stars[0]?.name,
      c.stars[0]?.description,
    ]
      .filter(Boolean)
      .join(' ')
  );

  for (const [pattern, id] of CELL_PLACE_MARKER_RULES) {
    if (pattern.test(textBag)) return id;
  }

  if (c.derelicts.length > 0) return 'factory';
  if (c.ships.length > 0) return 'vehicle';
  if (c.creatures.length > 0) return 'cave';
  if (c.planets.length > 0) return 'city-ruins';
  if (c.sightings.length > 0) return 'radio-signal';
  if (c.stars.length > 0) return 'radiation';
  if (c.npcs.length > 0) return 'cabin';
  if (c.hooks && c.hooks.length > 0) return 'quest';
  return 'waypoint';
};

export const resolveCellMarkerUrl = (c: ISectorCell): string => {
  const id = inferCellMarkerId(c);
  const discovered = c.markerDiscovered !== false;
  return getFo4MarkerUrl(id, discovered) || getFo4MarkerUrl('waypoint', discovered) || '';
};

export const hasCellContent = (c: ISectorCell): boolean => {
  return (
    c.stars.length > 0 ||
    c.planets.length > 0 ||
    c.settlements.length > 0 ||
    c.ships.length > 0 ||
    c.derelicts.length > 0 ||
    c.vaults.length > 0 ||
    c.creatures.length > 0 ||
    c.npcs.length > 0 ||
    c.sightings.length > 0 ||
    (Array.isArray(c.hooks) && c.hooks.length > 0) ||
    Boolean(c.markerId) ||
    Boolean(c.powerArmor) ||
    (Boolean(c.name?.trim()) && c.name !== c.id)
  );
};

export const CellLabel = (c: ISectorCell, id: string) => {
  let label = c.name ? c.name : '';
  let type = '';
  const v: { [index: string]: number } = {
    [ESettPop.Few]: 1,
    [ESettPop.Dozens]: 2,
    [ESettPop.Hundreds]: 3,
    [ESettPop.Thousands]: 4,
    [ESettPop.TensOfThou]: 5,
  };
  Object.values(ESettPop).forEach((popKey) => {
    const translated = translateKey(`enums.settPop.${popKey}`);
    if (translated && v[popKey] !== undefined) {
      v[translated] = v[popKey];
      v[translated.toLowerCase()] = v[popKey];
    }
  });

  if (c.sightings.length > 0) {
    label = c.sightings[0].name;
    type = ESectorOpts.Sightings;
  }
  if (c.npcs.length > 0) {
    label = c.npcs[0].name;
    type = ESectorOpts.NPCs;
  }
  if (c.creatures.length > 0) {
    label = c.creatures[0].name;
    type = ESectorOpts.Creatures;
  }
  if (c.vaults.length > 0) {
    label = c.vaults[0].name;
    type = ESectorOpts.Vaults;
  }
  if (c.derelicts.length > 0) {
    label = c.derelicts[0].name;
    type = ESectorOpts.Derelicts;
  }
  if (c.ships.length > 0) {
    label = c.ships[0].name;
    type = ESectorOpts.Ships;
  }
  if (c.planets.length > 0) {
    label = c.planets[0].name;
    type = ESectorOpts.Planets;
  }
  if (c.stars.length > 0) {
    label = c.stars[0].name;
    type = ESectorOpts.Stars;
  }
  if (c.settlements.length > 0) {
    let largest = -1;
    c.settlements.forEach((s) => {
      const pop = (s.population || '').trim();
      const weight = v[pop] ?? v[pop.toLowerCase()] ?? (pop ? 6 : 0);
      if (weight > largest) {
        largest = weight;
        label = s.name;
      }
    });
    type = ESectorOpts.Settlements;
  }
  if (c.name !== id) label = c.name;
  return { label, type };
};

export const NewSector = (): ISector => {
  return {
    name: rollSectorName(),
    region: ERegion.Terminus,
    control: '',
    cells: {},
    notes: '',
  };
};

export const NewStar = (): IStar => {
  return {
    name: translateKey('sector.defaults.newClimate'),
    description: '',
  };
};

export const NewSighting = (): ISighting => {
  return {
    name: translateKey('sector.defaults.newSighting'),
    notes: '',
  };
};

export const NewPlanet = (type?: EPClass): IPlanet => {
  return {
    type: type ? type : EPClass.Desert,
    name: '',
    description: '',
    atmosphere: '',
    settlements: '',
    observed: '',
    feature: '',
    life: '',
    notes: '',
  };
};

export const NewSettlement = (loc?: ESLocation): ISettlement => {
  return {
    name: '',
    location: loc ? loc : ESLocation.Planetside,
    population: '',
    firstLook: '',
    initialContact: '',
    authority: '',
    projects: '',
    trouble: '',
    notes: '',
  };
};

export const NewShip = (): IStarship => {
  return {
    name: '',
    class: '',
    fleet: '',
    factionId: '',
    initialContact: '',
    firstLook: '',
    mission: '',
    notes: '',
  };
};
