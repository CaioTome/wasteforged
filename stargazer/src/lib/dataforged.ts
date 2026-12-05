import { computed, ComputedRef, ref } from 'vue';
import {
  getStarforgedData as getDataforgedDataset,
  starforged as canonicalStarforged,
  IMoveCategory,
  ISettingTruth,
  Starforged,
  StarforgedLocale,
} from 'dataforged';
import { AppLocale } from 'src/components/models';
import wasteforgedCore from 'src/data/wasteforged-core.json';

export const wasteforgedTruths: ISettingTruth[] =
  wasteforgedCore.settingTruths as unknown as ISettingTruth[];

export const wasteforgedMoveCategories: IMoveCategory[] =
  wasteforgedCore.moveCategories as unknown as IMoveCategory[];

const activeLocale = ref<AppLocale>('pt-BR');

/** Canonical English Starforged dataset for internal $id / key mapping. */
export const starforgedEN: Starforged = canonicalStarforged;

let cachedWasteforgedPtBr: Starforged | null = null;

function buildWasteforgedPtBr(): Starforged {
  if (cachedWasteforgedPtBr) return cachedWasteforgedPtBr;

  const basePt = getDataforgedDataset('pt-BR');
  const oracleCategories = JSON.parse(JSON.stringify(basePt['Oracle Categories'])) as Starforged['Oracle Categories'];

  // Patch Pagar o Preço (42-44) para incluir Exposição à Contaminação
  const moveOracles = oracleCategories.find((c) => c.$id === 'Starforged/Oracles/Moves');
  const payThePrice = moveOracles?.Oracles?.find((o) => o.$id === 'Starforged/Oracles/Moves/Pay_the_Price');
  if (payThePrice?.Table) {
    const row42 = payThePrice.Table.find((r) => r.Floor === 42 && r.Ceiling === 44);
    if (row42) {
      row42.Result = 'Você sofre exposição à Contaminação (faça Suportar Contaminação) ou um efeito nocivo do ambiente.';
    }
  }

  cachedWasteforgedPtBr = {
    ...basePt,
    'Move Categories': wasteforgedMoveCategories,
    'Setting Truths': [...wasteforgedTruths, ...basePt['Setting Truths']],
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
