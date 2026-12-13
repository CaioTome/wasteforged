import { v4 as uuid } from 'uuid';
import { IFaction, IRelationship } from 'src/components/models';
import { getActiveLocale } from 'src/lib/dataforged';
import * as oracle from 'src/lib/oracles';
import { d } from 'src/lib/roll';
import { resolveTag } from 'src/lib/structures';
import { NewProgressTrack } from 'src/lib/tracks';
import { NewFactionReputation } from 'src/lib/wasteforgedHelpers';

const cleanOracleLabel = (raw: string): string => {
  return raw.replace(/⏵/g, '').replace(/\s+/g, ' ').trim();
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
    reputation: NewFactionReputation(),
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
