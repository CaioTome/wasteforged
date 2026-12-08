import {
  ICharacter,
  IChemState,
  IContaminationTrack,
  IScrapLedger,
  ISGAsset,
  IWealthTrack,
} from 'src/components/models';

export const GHOUL_ASSET_ID = 'wasteforged-path-ghoul-filho-da-radiacao';
export const CHEMIST_ASSET_ID = 'wasteforged-path-quimico-do-ermo-chems';
export const DEVOUT_ASSET_ID = 'wasteforged-path-devoto-da-contaminacao';
export const POWER_ARMOR_ASSET_ID = 'wasteforged-support-vehicle-power-armor';
export const HEAVY_WEAPONS_ASSET_ID = 'wasteforged-path-armamento-pesado-fat-man';
export const STEALTH_BOY_ASSET_ID = 'wasteforged-path-stealth-boy';
export const RADIO_ASSET_ID = 'wasteforged-path-voz-do-ermo';
export const DECON_ARCH_ASSET_ID = 'wasteforged-module-arco-de-descontaminacao';

export const CONTAMINATION_TICKS: Record<number, number> = {
  1: 1, // Problemático (1/4 caixa)
  2: 2, // Perigoso (1/2 caixa)
  3: 4, // Formidável (1 caixa)
  4: 8, // Extremo (2 caixas)
  5: 12, // Épico (3 caixas)
};

export const NewContaminationTrack = (): IContaminationTrack => ({
  difficulty: 1,
  boxes: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  blocks: 0,
  protectedSteps: 0,
  notes: '',
});

export const NewScrapLedger = (): IScrapLedger => ({
  upkeep: 0,
  entries: [],
  cappedBuyUsed: false,
  detailedMode: true,
});

export const NewChemState = (): IChemState => ({
  combatChemActive: false,
});

export const findCharacterAsset = (character: ICharacter, assetId: string): ISGAsset | undefined => {
  return character.assets.find((a) => a.id === assetId || a.dfId === assetId);
};

export const hasActiveAsset = (character: ICharacter, assetId: string): boolean => {
  return Boolean(findCharacterAsset(character, assetId));
};

export const getGhoulIgnoredBlocks = (character: ICharacter): number => {
  return hasActiveAsset(character, GHOUL_ASSET_ID) ? 2 : 0;
};

export const getEffectiveContaminationBlocks = (character: ICharacter): number => {
  const blocks = character.contamination?.blocks || 0;
  return Math.max(0, blocks - getGhoulIgnoredBlocks(character));
};

export const getEffectiveMaxHealth = (character: ICharacter): number => {
  return Math.max(character.tracks.health.min, character.tracks.health.max - getEffectiveContaminationBlocks(character));
};

export const clampHealthToContamination = (character: ICharacter): void => {
  const maxHealth = getEffectiveMaxHealth(character);
  if (character.tracks.health.value > maxHealth) {
    character.tracks.health.value = maxHealth;
  }
};

export const getContaminationTotalTicks = (track?: IContaminationTrack): number => {
  if (!track) return 0;
  return track.boxes.reduce((sum, v) => sum + (v || 0), 0);
};

export const setContaminationBoxesFromTicks = (track: IContaminationTrack, totalTicks: number): void => {
  let rem = Math.max(0, Math.min(40, totalTicks));
  for (let i = 0; i < 10; i++) {
    const fill = Math.min(4, rem);
    track.boxes[i] = fill;
    rem -= fill;
  }
};

export const applyContaminationTreatment = (
  character: ICharacter,
  extraBoxes = 0
): { removedBlocks: number; removedTicks: number } => {
  if (!character.contamination) {
    character.contamination = NewContaminationTrack();
  }
  const cont = character.contamination;
  let removedBlocks = 0;
  let removedTicks = 0;

  // Movimento Curar: remove 1 Bloqueio X (se > 0) ou 1 caixa (4 marcas) sem zerar o progresso restante
  if (cont.blocks > 0) {
    cont.blocks = Math.max(0, cont.blocks - 1);
    removedBlocks += 1;
  } else {
    const curTicks = getContaminationTotalTicks(cont);
    const nextTicks = Math.max(0, curTicks - 4);
    removedTicks += curTicks - nextTicks;
    setContaminationBoxesFromTicks(cont, nextTicks);
  }

  // Caixas extras (ex.: RadAway ou Arco de Descontaminação)
  if (extraBoxes > 0) {
    const curTicks = getContaminationTotalTicks(cont);
    const needed = extraBoxes * 4;
    if (curTicks >= needed) {
      setContaminationBoxesFromTicks(cont, curTicks - needed);
      removedTicks += needed;
    } else {
      const leftover = needed - curTicks;
      removedTicks += curTicks;
      setContaminationBoxesFromTicks(cont, 0);
      if (cont.blocks > 0 && leftover >= 4) {
        const extraBlocks = Math.min(cont.blocks, Math.floor(leftover / 4));
        cont.blocks -= extraBlocks;
        removedBlocks += extraBlocks;
      }
    }
  }

  clampHealthToContamination(character);
  return { removedBlocks, removedTicks };
};

export const addContaminationTicks = (
  character: ICharacter,
  ticksToAdd: number
): {
  addedTicks: number;
  overflowCount: number;
  canChooseGhoulMetabolism: boolean;
  cellularCollapseTriggered: boolean;
} => {
  if (!character.contamination) {
    character.contamination = NewContaminationTrack();
  }
  const cont = character.contamination;
  const ghoulAsset = findCharacterAsset(character, GHOUL_ASSET_ID);
  let total = getContaminationTotalTicks(cont) + Math.max(0, ticksToAdd);
  let overflowCount = 0;
  let canChooseGhoulMetabolism = false;
  let cellularCollapseTriggered = false;

  while (total >= 40) {
    total -= 40;
    overflowCount++;
    if (cont.blocks >= 5) {
      cellularCollapseTriggered = true;
    } else if (ghoulAsset && !ghoulAsset.ghoulMetabolismUsed && overflowCount === 1) {
      // Deixa o modal de escolha do Ghoul decidir entre +1 Saúde (1x/cena) ou +1 Bloqueio X
      canChooseGhoulMetabolism = true;
    } else {
      cont.blocks = Math.min(5, cont.blocks + 1);
    }
  }

  setContaminationBoxesFromTicks(cont, total);
  clampHealthToContamination(character);

  return {
    addedTicks: ticksToAdd,
    overflowCount,
    canChooseGhoulMetabolism,
    cellularCollapseTriggered,
  };
};

export const getAbstractWealthValue = (wealth?: IWealthTrack): number => {
  if (!wealth || !Array.isArray(wealth.boxes)) return 0;
  const totalTicks = wealth.boxes.reduce((sum, v) => sum + (Number(v) || 0), 0);
  return Math.floor(totalTicks / 4);
};

export const spendAbstractWealth = (wealth: IWealthTrack | undefined, points: number): boolean => {
  if (!wealth || !Array.isArray(wealth.boxes) || points <= 0) return false;
  if (getAbstractWealthValue(wealth) < points) return false;
  let ticks = points * 4;
  for (let i = wealth.boxes.length - 1; i >= 0 && ticks > 0; i--) {
    while (wealth.boxes[i] > 0 && ticks > 0) {
      wealth.boxes[i]--;
      ticks--;
    }
  }
  return true;
};
