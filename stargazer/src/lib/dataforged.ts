import { computed, ComputedRef, ref } from 'vue';
import {
  getStarforgedData as getDataforgedDataset,
  starforged as canonicalStarforged,
  IMoveCategory,
  Starforged,
  StarforgedLocale,
} from 'dataforged';
import { AppLocale } from 'src/components/models';
import { FO4_CHAOS, FO4_DISCOVERY } from 'src/lib/fallout4Oracles';
import wasteforgedCore from 'src/data/wasteforged-core.json';

export const wasteforgedMoveCategories: IMoveCategory[] =
  wasteforgedCore.moveCategories as unknown as IMoveCategory[];

const activeLocale = ref<AppLocale>('pt-BR');

/** Canonical English Starforged dataset for internal $id / key mapping. */
export const starforgedEN: Starforged = canonicalStarforged;

let cachedWasteforgedPtBr: Starforged | null = null;

const SCIFI_REPLACEMENTS: ReadonlyArray<[RegExp, string]> = [
  [/\bporta-naves\b/gi, 'comboio blindado'],
  [/\bcoura[çc]ado\b/gi, 'blindado pesado'],
  [/\bfrota estelar\b/gi, 'comboio armado'],
  [/\bmotor de salto\b/gi, 'reator de fusão'],
  [/\bnaves? estelar(es)?\b/gi, 'veículo de caravana'],
  [/\bespa[çc]onaves?\b/gi, 'veículo blindado'],
  [/\bconstrutor de naves\b/gi, 'mecânico de oficinas'],
  [/\bconstru[çc][ãa]o de naves\b/gi, 'montagem de veículos'],
  [/\bviajante espacial\b/gi, 'andarilho dos ermos'],
  [/\btrajes? espaciais?\b/gi, 'traje antirradiação'],
  [/\btraje espacial\b/gi, 'traje antirradiação'],
  [/\bminera[çc][ãa]o de asteroides\b/gi, 'garimpo de sucata'],
  [/\basteroides?\b/gi, 'destroços'],
  [/\bcometas?\b/gi, 'sinalizador no céu'],
  [/\bnebulosas?\b/gi, 'nuvem radioativa'],
  [/\bdom[íi]nio estelar\b/gi, 'domínio territorial'],
  [/\blegado estelar\b/gi, 'legado pré-guerra'],
  [/\bnavega[çc][ãa]o interestelar\b/gi, 'rotas de caravana'],
  [/\binterestelar(es)?\b/gi, 'regional'],
  [/\bestelar(es)?\b/gi, 'dos ermos'],
  [/\bespa[çc]o profundo\b/gi, 'zona subterrânea'],
  [/\bno espa[çc]o\b/gi, 'nos ermos'],
  [/\bdo espa[çc]o\b/gi, 'do horizonte'],
  [/\bplanetas? jovianos?\b/gi, 'zona de névoa tóxica'],
  [/\bmundo joviano\b/gi, 'mar reluzente'],
  [/\bjovianos?\b/gi, 'tóxico'],
  [/\bplanetas?\b/gi, 'região'],
  [/\bplanet[áa]ri[oa]s?\b/gi, 'terrestre'],
  [/\bem [óo]rbita\b/gi, 'em posição elevada'],
  [/\borbitais?\b/gi, 'elevado'],
  [/\borbital\b/gi, 'elevado'],
  [/\bcofres? precursores?\b/gi, 'Refúgio Vault-Tec'],
  [/\bprecursores?\b/gi, 'pré-guerra'],
  [/\balien[íi]genas?\b/gi, 'anômalo'],
  [/\bgravidade zero\b/gi, 'instabilidade estrutural'],
  [/\bgravitacional\b/gi, 'sísmica'],
  [/\btempestade de radia[çc][ãa]o solar\b/gi, 'tempestade radioativa'],
  [/\bdistor[çc][õo]es poderosas de tempo ou espa[çc]o\b/gi, 'anomalia radioativa extrema'],
  [/\bespa[çc]o-tempo\b/gi, 'radiação'],
  [/\bnumerosa[s]? luas\b/gi, 'torres de transmissão no horizonte'],
  [/\bfrota\b/gi, 'comboio'],
];

function sanitizeSciFiText(input: string): string {
  let out = input;
  for (const [pattern, replacement] of SCIFI_REPLACEMENTS) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

function sanitizeOracleTree(categories: Starforged['Oracle Categories']): void {
  const walk = (cat: Starforged['Oracle Categories'][number]) => {
    if (Array.isArray(cat.Oracles)) {
      for (const o of cat.Oracles) {
        if (typeof o.Description === 'string') o.Description = sanitizeSciFiText(o.Description);
        if (Array.isArray(o.Table)) {
          for (const row of o.Table) {
            if (typeof row.Result === 'string') row.Result = sanitizeSciFiText(row.Result);
          }
        }
      }
    }
    if (Array.isArray(cat.Categories)) {
      for (const sub of cat.Categories) {
        walk(sub);
      }
    }
  };
  for (const cat of categories) {
    walk(cat);
  }
}

function buildWasteforgedPtBr(): Starforged {
  if (cachedWasteforgedPtBr) return cachedWasteforgedPtBr;

  const basePt = getDataforgedDataset('pt-BR');
  const oracleCategories = JSON.parse(JSON.stringify(basePt['Oracle Categories'])) as Starforged['Oracle Categories'];

  // Sanitize remaining sci-fi vocabulary across runtime PT-BR oracle tables
  sanitizeOracleTree(oracleCategories);

  // Patch Move Oracles: Pay the Price (42-44), Make a Discovery (FO4 23 rows), Confront Chaos (FO4 23 rows)
  const moveOracles = oracleCategories.find((c) => c.$id === 'Starforged/Oracles/Moves');
  const payThePrice = moveOracles?.Oracles?.find((o) => o.$id === 'Starforged/Oracles/Moves/Pay_the_Price');
  if (payThePrice?.Table) {
    const row42 = payThePrice.Table.find((r) => r.Floor === 42 && r.Ceiling === 44);
    if (row42) {
      row42.Result = 'Você sofre exposição à Contaminação (faça Suportar Contaminação) ou um efeito nocivo do ambiente.';
    }
  }

  const makeDiscovery = moveOracles?.Oracles?.find((o) => o.$id === 'Starforged/Oracles/Moves/Make_a_Discovery');
  if (makeDiscovery) {
    makeDiscovery.Table = FO4_DISCOVERY.map((r) => ({
      $id: `Starforged/Oracles/Moves/Make_a_Discovery/${r.floor}-${r.ceiling}`,
      Floor: r.floor,
      Ceiling: r.ceiling,
      Result: r.result,
    }));
  }

  const confrontChaos = moveOracles?.Oracles?.find((o) => o.$id === 'Starforged/Oracles/Moves/Confront_Chaos');
  if (confrontChaos) {
    confrontChaos.Table = FO4_CHAOS.map((r) => ({
      $id: `Starforged/Oracles/Moves/Confront_Chaos/${r.floor}-${r.ceiling}`,
      Floor: r.floor,
      Ceiling: r.ceiling,
      Result: r.result,
    }));
  }

  cachedWasteforgedPtBr = {
    ...basePt,
    'Move Categories': wasteforgedMoveCategories,
    'Setting Truths': [],
    'Oracle Categories': oracleCategories,
  };
  return cachedWasteforgedPtBr;
}

/** Reactive read-only active locale for dataforged lookups. */
export const activeDataLocale: ComputedRef<AppLocale> = computed((): AppLocale => activeLocale.value);

export function getActiveLocale(): AppLocale {
  return activeLocale.value;
}

export function setDataforgedLocale(locale: AppLocale): void {
  activeLocale.value = locale;
}

export function getStarforgedForLocale(locale: StarforgedLocale): Starforged {
  return locale === 'pt-BR' ? buildWasteforgedPtBr() : getDataforgedDataset(locale);
}

/** Synchronous accessor for src/lib/*.ts helpers; also tracks activeLocale inside computed(). */
export function getCurrentStarforged(): Starforged {
  return activeLocale.value === 'pt-BR' ? buildWasteforgedPtBr() : getDataforgedDataset(activeLocale.value);
}

/** Reactive ComputedRef<Starforged> for Vue templates and computed properties. */
export const currentStarforged: ComputedRef<Starforged> = computed((): Starforged => getCurrentStarforged());
