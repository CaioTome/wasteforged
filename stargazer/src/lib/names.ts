import { EPClass } from 'src/components/models';
import {
  FO4_CARAVAN_NAMES,
  FO4_CLIMATE_CONDITIONS,
  FO4_PLACES,
  FO4_REGION_NAMES,
} from 'src/lib/fallout4Oracles';
import { generateFactionName } from 'src/lib/generators';
import * as oracle from 'src/lib/oracles';

export type NameKind =
  | 'planet'
  | 'star'
  | 'character'
  | 'callsign'
  | 'settlement'
  | 'starship'
  | 'sector'
  | 'faction';

export interface NameOptions {
  planetClass?: EPClass | string;
}

const VALID_PLANET_CLASSES = new Set<string>(Object.values(EPClass));

const cleanName = (raw: string): string => {
  return raw.replace(/⏵/g, '').replace(/\s+/g, ' ').trim();
};

const resolvePlanetClass = (planetClass?: EPClass | string): string => {
  if (planetClass && VALID_PLANET_CLASSES.has(planetClass)) {
    return planetClass;
  }
  return EPClass.Rocky;
};

export const isCompositeNameKind = (kind: NameKind): boolean => {
  return kind === 'character' || kind === 'sector' || kind === 'faction';
};

export const rollSectorName = (): string => {
  return FO4_REGION_NAMES[Math.floor(Math.random() * FO4_REGION_NAMES.length)];
};

export const rollName = (kind: NameKind, opts?: NameOptions): string => {
  switch (kind) {
    case 'planet': {
      void opts;
      const place = FO4_PLACES[Math.floor(Math.random() * FO4_PLACES.length)];
      return place.result;
    }
    case 'star':
      return FO4_CLIMATE_CONDITIONS[Math.floor(Math.random() * FO4_CLIMATE_CONDITIONS.length)];
    case 'character': {
      const given = cleanName(oracle.roll('Starforged/Oracles/Characters/Name/Given_Name'));
      const family = cleanName(oracle.roll('Starforged/Oracles/Characters/Name/Family_Name'));
      return `${given} ${family}`.trim();
    }
    case 'callsign':
      return cleanName(oracle.roll('Starforged/Oracles/Characters/Name/Callsign'));
    case 'settlement':
      return cleanName(oracle.roll('Starforged/Oracles/Settlements/Name'));
    case 'starship':
      return FO4_CARAVAN_NAMES[Math.floor(Math.random() * FO4_CARAVAN_NAMES.length)];
    case 'sector':
      return rollSectorName();
    case 'faction':
      return generateFactionName();
  }
};

export const generateNameBatch = (kind: NameKind, count = 5, opts?: NameOptions): string[] => {
  const set = new Set<string>();
  let attempts = 0;
  while (set.size < count && attempts < count * 6) {
    attempts++;
    const next = rollName(kind, opts);
    if (next) set.add(next);
  }
  return Array.from(set);
};

export const listRecommendedNames = (kind: NameKind, opts?: NameOptions): string[] => {
  switch (kind) {
    case 'planet': {
      const cls = resolvePlanetClass(opts?.planetClass);
      const fo4Places = FO4_PLACES.map((p) => p.result);
      const baseSamples = oracle.values(`Starforged/Oracles/Planets/${cls}/Sample Names`).map(cleanName).filter(Boolean);
      return Array.from(new Set([...fo4Places, ...baseSamples]));
    }
    case 'star':
      return [...FO4_CLIMATE_CONDITIONS];
    case 'callsign':
      return oracle.values('Starforged/Oracles/Characters/Name/Callsign').map(cleanName).filter(Boolean);
    case 'settlement':
      return oracle.values('Starforged/Oracles/Settlements/Name').map(cleanName).filter(Boolean);
    case 'starship':
      return [...FO4_CARAVAN_NAMES];
    case 'sector':
      return [...FO4_REGION_NAMES];
    case 'character':
    case 'faction':
      return generateNameBatch(kind, 12, opts);
  }
};
