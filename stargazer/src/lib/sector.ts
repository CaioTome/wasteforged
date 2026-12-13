import { v4 as uuid } from 'uuid';
import {
  ECellStatus,
  EDerelictType,
  EDerelictZone,
  EEnv,
  EPClass,
  ERegion,
  ESLocation,
  ICellAnnotation,
  ICreature,
  IDerelict,
  INPC,
  IPlanet,
  ISector,
  ISectorCell,
  ISettlement,
  IStarship,
  IVault,
} from 'src/components/models';

import { translateKey } from 'src/i18n';
import { getFo4MarkerUrl } from 'src/lib/fo4Icons';
import { rollSectorName } from './names';
import { NewProgressTrack } from './tracks';

export const NewAnnotation = (title = '', text = '', icon = ''): ICellAnnotation => {
  return {
    id: uuid(),
    title,
    icon: icon || undefined,
    text,
  };
};

export const formatOracleAsAnnotation = (
  title: string,
  fields: Record<string, unknown>,
  icon = ''
): ICellAnnotation => {
  const lines: string[] = [];
  Object.entries(fields).forEach(([key, val]) => {
    if (key === 'name' || key === 'track' || key === 'connection' || key === 'bond') return;
    if (typeof val === 'string' && val.trim()) {
      lines.push(`${key}: ${val.trim()}`);
    } else if (val && typeof val === 'object' && !Array.isArray(val)) {
      Object.entries(val as Record<string, unknown>).forEach(([subKey, subVal]) => {
        if (typeof subVal === 'string' && subVal.trim()) {
          lines.push(`${key}.${subKey}: ${subVal.trim()}`);
        }
      });
    }
  });
  return NewAnnotation(title, lines.join('\n'), icon);
};

export const NewCell = (id: string, name?: string): ISectorCell => {
  return {
    id,
    stat: ECellStatus.Empty,
    name: name ? name : id,
    annotations: [],
    markerId: '',
    markerDiscovered: true,
    powerArmor: false,
  };
};

export const resolveAnnotationIconUrl = (iconId?: string, discovered = true): string => {
  const id = iconId && getFo4MarkerUrl(iconId, discovered) ? iconId : 'waypoint';
  return getFo4MarkerUrl(id, discovered) || getFo4MarkerUrl('waypoint', discovered) || '';
};

export const resolveCellMarkerUrl = (c: ISectorCell): string => {
  const discovered = c.markerDiscovered !== false;
  if (c.markerId && getFo4MarkerUrl(c.markerId, discovered)) {
    return getFo4MarkerUrl(c.markerId, discovered) || '';
  }
  const firstIcon = Array.isArray(c.annotations)
    ? c.annotations.find((a) => a.icon && getFo4MarkerUrl(a.icon, discovered))?.icon
    : undefined;
  const id = firstIcon || 'waypoint';
  return getFo4MarkerUrl(id, discovered) || getFo4MarkerUrl('waypoint', discovered) || '';
};

export const hasCellContent = (c: ISectorCell): boolean => {
  return (
    (Array.isArray(c.annotations) && c.annotations.length > 0) ||
    Boolean(c.markerId) ||
    Boolean(c.powerArmor) ||
    (Boolean(c.name?.trim()) && c.name !== c.id)
  );
};

export const CellLabel = (c: ISectorCell, id: string): { label: string; type: string } => {
  const customName = c.name?.trim();
  if (customName && customName !== id) {
    return { label: customName, type: '' };
  }
  if (Array.isArray(c.annotations) && c.annotations.length > 0) {
    const withIcon = c.annotations.find((a) => Boolean(a.icon) && Boolean(a.title?.trim()));
    if (withIcon) {
      return { label: withIcon.title.trim(), type: '' };
    }
    const firstTitled = c.annotations.find((a) => Boolean(a.title?.trim()));
    if (firstTitled) {
      return { label: firstTitled.title.trim(), type: '' };
    }
  }
  return { label: customName || id, type: '' };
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

// --- Oracle-only constructors (used by components/Oracles/*, not by the Map) ---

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
