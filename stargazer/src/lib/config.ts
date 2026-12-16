import { ERegion, IConfig, IRegionConfig, ISelectOpt } from 'src/components/models';
import { defaultTheme } from './theme';

export function defaultRegions(): IRegionConfig[] {
  return [
    { id: ERegion.Terminus, name: 'Terminus', baseRegion: ERegion.Terminus, locked: true },
    { id: ERegion.Outlands, name: 'Outlands', baseRegion: ERegion.Outlands, locked: true },
    { id: ERegion.Expanse, name: 'Expanse', baseRegion: ERegion.Expanse, locked: true },
  ];
}

export function getRegionOptions(config: IConfig, t: (key: string) => string): ISelectOpt[] {
  const regions = config.regions && config.regions.length > 0 ? config.regions : defaultRegions();
  return regions.map((r) => ({
    label: r.locked && r.name === r.baseRegion ? t(`enums.region.${r.baseRegion}`) : r.name,
    value: r.id,
  }));
}

export function resolveBaseRegion(config: IConfig, regionId: string): ERegion {
  const regions = config.regions && config.regions.length > 0 ? config.regions : defaultRegions();
  const found = regions.find((r) => r.id === regionId);
  if (found) return found.baseRegion;
  if (Object.values(ERegion).includes(regionId as ERegion)) return regionId as ERegion;
  return ERegion.Terminus;
}

export function NewConfig(): IConfig {
  return {
    id: 1,
    current: '',
    sector: 0,
    index: [],
    edit: true,
    skipBoot: false,
    wealthTrack: true,
    radiationTrack: true,
    attributeProgression: false,
    crtMode: true,
    locale: 'pt-BR',
    theme: defaultTheme(),
    regions: defaultRegions(),
    map: {
      height: 400,
      width: 800,
      hexSize: 20,
      animations: false,
      topoGrid: true,
      showLabels: true,
    },
  };
}
