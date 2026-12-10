import {
  ICharacter,
  IContaminationTrack,
  IFactionReputation,
  IReputationTrack,
  IScrapLedger,
  IWealthTrack,
} from 'src/components/models';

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
  notes: '',
});

export const NewScrapLedger = (): IScrapLedger => ({
  upkeep: 0,
  entries: [],
  cappedBuyUsed: false,
  detailedMode: true,
});

export const getEffectiveContaminationBlocks = (character: ICharacter): number => {
  return Math.max(0, character.contamination?.blocks || 0);
};

export const getEffectiveMaxHealth = (character: ICharacter): number => {
  return Math.max(
    character.tracks.health.min,
    character.tracks.health.max - getEffectiveContaminationBlocks(character)
  );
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

export const addContaminationTicks = (
  character: ICharacter,
  ticksToAdd: number
): {
  addedTicks: number;
  overflowCount: number;
  cellularCollapseTriggered: boolean;
} => {
  if (!character.contamination) {
    character.contamination = NewContaminationTrack();
  }
  const cont = character.contamination;
  let total = getContaminationTotalTicks(cont) + Math.max(0, ticksToAdd);
  let overflowCount = 0;
  let cellularCollapseTriggered = false;

  while (total >= 40) {
    total -= 40;
    overflowCount++;
    if (cont.blocks >= 5) {
      cellularCollapseTriggered = true;
    } else {
      cont.blocks = Math.min(5, cont.blocks + 1);
    }
  }

  setContaminationBoxesFromTicks(cont, total);
  clampHealthToContamination(character);

  return {
    addedTicks: ticksToAdd,
    overflowCount,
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

export const REPUTATION_TICKS: Record<number, number> = {
  1: 1, // Problemático (1 marcação)
  2: 2, // Perigoso (2 marcações)
  3: 4, // Formidável (1 caixa)
  4: 8, // Extremo (2 caixas)
  5: 12, // Épico (3 caixas)
};

export const NewReputationTrack = (): IReputationTrack => ({
  boxes: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
});

export const NewFactionReputation = (): IFactionReputation => ({
  fame: NewReputationTrack(),
  infamy: NewReputationTrack(),
});

export const normalizeReputationTrack = (track?: Partial<IReputationTrack>): IReputationTrack => {
  const boxes = track && Array.isArray(track.boxes) ? track.boxes.slice(0, 10) : [];
  while (boxes.length < 10) boxes.push(0);
  return {
    boxes: boxes.map((v) => Math.max(0, Math.min(4, Math.floor(Number(v) || 0)))),
  };
};

export const normalizeFactionReputation = (rep?: Partial<IFactionReputation>): IFactionReputation => ({
  fame: normalizeReputationTrack(rep?.fame),
  infamy: normalizeReputationTrack(rep?.infamy),
});

export const getReputationTotalTicks = (track?: IReputationTrack): number => {
  if (!track || !Array.isArray(track.boxes)) return 0;
  return track.boxes.reduce((sum, v) => sum + Math.max(0, Math.min(4, Number(v) || 0)), 0);
};

export const getReputationFilledBoxes = (track?: IReputationTrack): number => {
  return Math.floor(getReputationTotalTicks(track) / 4);
};

export const adjustReputationTicks = (track: IReputationTrack, deltaTicks: number): void => {
  const current = getReputationTotalTicks(track);
  let rem = Math.max(0, Math.min(40, current + deltaTicks));
  for (let i = 0; i < 10; i++) {
    const fill = Math.min(4, rem);
    track.boxes[i] = fill;
    rem -= fill;
  }
};
