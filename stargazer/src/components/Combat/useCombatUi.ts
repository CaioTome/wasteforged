import { computed, ref, watch } from 'vue';
import { Dialog, uid } from 'quasar';
import { useI18n } from 'vue-i18n';
import {
  ICombatFoe,
  ICombatTensionClock,
  IImpacts,
  IProgressTrack,
  ISGAsset,
  ITransientConditions,
  TensionClockMode,
} from 'src/components/models';
import { useCampaign } from 'src/store/campaign';
import { NewCombatState } from 'src/lib/campaign';
import { Difficulty, NewProgressTrack, recalculateMomentumLimits } from 'src/lib/tracks';
import { d, moveRoll, updateResults } from 'src/lib/roll';
import * as oracle from 'src/lib/oracles';
import {
  CONTAMINATION_TICKS,
  GHOUL_ASSET_ID,
  NewContaminationTrack,
  addContaminationTicks,
  clampHealthToContamination,
  findCharacterAsset,
  getEffectiveMaxHealth,
} from 'src/lib/wasteforgedHelpers';
import { runStructure } from 'src/lib/structures';
import {
  buildCombatOutcome,
  buildDecisiveOutcome,
  buildDecisiveTableFollowUp,
  buildFaceDefeat,
  buildNoRollSuffer,
  buildSufferCost,
  buildSufferOutcome,
  buildThresholdGroup,
  buildThresholdMoveOutcome,
  decisiveOutcome,
  interpretThresholdOracle,
  previewBurnOutcome,
} from './rules';
import {
  CombatEffect,
  CombatMoveId,
  ICombatAlert,
  ICombatLogEntry,
  INote,
  ISufferTarget,
  MeterKey,
  ORACLE_IDS,
  Outcome,
  Severity,
  StatKey,
  SufferMoveId,
  ThresholdMoveId,
} from './types';

interface ICombatSnapshot {
  inControl: boolean;
  momentumValue: number;
  health: number;
  spirit: number;
  supply: number;
  pendingNextMoveBonus: number;
  objectivesBoxes: number[][];
  assetTracks: Array<{ idx: number; value: number; battered?: boolean; cursed?: boolean }>;
  impacts: IImpacts;
  vowsCount: number;
}

export interface IEffectChip {
  label: string;
  icon: string;
  color: string;
}

const isVehicleAsset = (a: ISGAsset): boolean =>
  a.track !== undefined &&
  (a.battered !== undefined ||
    a.assetTypeId === 'Starforged/Assets/Command_Vehicle' ||
    a.assetTypeId === 'Starforged/Assets/Support_Vehicle' ||
    a.type === 'Command Vehicle' ||
    a.type === 'Support Vehicle');

const isCompanionAsset = (a: ISGAsset): boolean =>
  a.track !== undefined && (a.assetTypeId === 'Starforged/Assets/Companion' || a.type === 'Companion');

const formatTargetName = (a: ISGAsset): string =>
  a.input?.text?.trim() ? `${a.input.text.trim()} (${a.title})` : a.title;

const cloneImpacts = (impacts: IImpacts): IImpacts => {
  const copy: IImpacts = {};
  Object.entries(impacts).forEach(([cat, items]) => {
    copy[cat] = items.map((item) => ({ ...item }));
  });
  return copy;
};

const markObjectiveTicks = (obj: IProgressTrack, ticksDelta: number): void => {
  if (ticksDelta > 0) {
    let rem = ticksDelta;
    for (let i = 0; i < obj.boxes.length && rem > 0; i++) {
      while (obj.boxes[i] < 4 && rem > 0) {
        obj.boxes[i]++;
        rem--;
      }
    }
  } else if (ticksDelta < 0) {
    let rem = Math.abs(ticksDelta);
    for (let i = obj.boxes.length - 1; i >= 0 && rem > 0; i--) {
      while (obj.boxes[i] > 0 && rem > 0) {
        obj.boxes[i]--;
        rem--;
      }
    }
  }
};

export const formatEffectChip = (
  effect: CombatEffect,
  t: (key: string, params?: Record<string, string | number>) => string,
  assets: ISGAsset[]
): IEffectChip => {
  const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`);
  switch (effect.type) {
    case 'momentum':
      return {
        label: t('combat.result.effects.momentum', { delta: signed(effect.delta) }),
        icon: effect.delta >= 0 ? 'mdi-fire' : 'mdi-trending-down',
        color: effect.delta >= 0 ? 'positive' : 'negative',
      };
    case 'momentumReset':
      return { label: t('combat.result.effects.momentumReset'), icon: 'mdi-refresh', color: 'warning' };
    case 'control':
      return {
        label: t(effect.value ? 'combat.result.effects.controlOn' : 'combat.result.effects.controlOff'),
        icon: effect.value ? 'mdi-shield-check' : 'mdi-alert',
        color: effect.value ? 'positive' : 'negative',
      };
    case 'progress':
      return {
        label: t(effect.marks >= 0 ? 'combat.result.effects.progressAdd' : 'combat.result.effects.progressErase', {
          count: Math.abs(effect.marks),
        }),
        icon: effect.marks >= 0 ? 'mdi-progress-check' : 'mdi-progress-close',
        color: effect.marks >= 0 ? 'info' : 'negative',
      };
    case 'meter': {
      const meterName = t(`character.${effect.meter}`);
      return {
        label: t('combat.result.effects.meter', { delta: signed(effect.delta), meter: meterName }),
        icon: effect.meter === 'health' ? 'mdi-heart' : effect.meter === 'spirit' ? 'mdi-brain' : 'mdi-package-variant',
        color: effect.delta >= 0 ? 'positive' : 'negative',
      };
    }
    case 'assetTrack': {
      const asset = assets[effect.assetIdx];
      const name = asset ? formatTargetName(asset) : t('character.assets');
      return {
        label: t('combat.result.effects.assetTrack', { delta: signed(effect.delta), name }),
        icon: asset && isCompanionAsset(asset) ? 'mdi-paw' : 'mdi-rocket-launch',
        color: effect.delta >= 0 ? 'positive' : 'negative',
      };
    }
    case 'impact': {
      const key = `impacts.items.${effect.name}`;
      const translated = t(key);
      const impact = translated === key ? effect.name : translated;
      return {
        label: t('combat.result.effects.impactMarked', { impact }),
        icon: 'mdi-bandage',
        color: 'negative',
      };
    }
    case 'nextMoveBonus':
      return {
        label: t('combat.result.effects.nextMoveBonus', { n: effect.value }),
        icon: 'mdi-plus-circle',
        color: 'info',
      };
    case 'objective':
      return {
        label: t(
          effect.status === 'achieved' ? 'combat.result.effects.objectiveAchieved' : 'combat.result.effects.objectiveLost'
        ),
        icon: effect.status === 'achieved' ? 'mdi-check-circle' : 'mdi-flag-variant',
        color: effect.status === 'achieved' ? 'positive' : 'negative',
      };
    case 'extremeVow':
      return {
        label: t('combat.result.effects.extremeVow', { name: t(effect.nameKey) }),
        icon: 'mdi-sword-cross',
        color: 'warning',
      };
  }
};

export function useCombatUi() {
  const campaign = useCampaign();
  const { t } = useI18n();

  const ensureCombatExtras = (): void => {
    if (!campaign.data.combat) {
      campaign.data.combat = NewCombatState();
    }
    const c = campaign.data.combat;
    if (!Array.isArray(c.objectives)) c.objectives = [];
    if (!Array.isArray(c.tensionClocks)) c.tensionClocks = [];
    if (!Array.isArray(c.foes)) c.foes = [];
    if (typeof c.notes !== 'string') c.notes = '';
    if (!c.transientConditions) c.transientConditions = {};
  };
  ensureCombatExtras();

  const combat = computed(() => campaign.data.combat ?? NewCombatState());

  const logToJournal = ref(true);
  const combatAdds = ref(0);
  const pendingNextMoveBonus = ref(0);
  const targetObjectiveIdx = ref(0);
  const selectedVehicleIdx = ref(0);
  const selectedCompanionIdx = ref(0);
  const currentEntry = ref<ICombatLogEntry | null>(null);
  const history = ref<ICombatLogEntry[]>([]);
  const preOutcomeSnapshot = ref<ICombatSnapshot | null>(null);

  watch(
    () => combat.value.objectives.length,
    (len) => {
      if (len === 0) targetObjectiveIdx.value = 0;
      else if (targetObjectiveIdx.value >= len) targetObjectiveIdx.value = len - 1;
    }
  );

  const vehicles = computed<ISufferTarget[]>(() =>
    campaign.data.character.assets
      .map((a, assetIdx) => ({ a, assetIdx }))
      .filter(({ a }) => isVehicleAsset(a))
      .map(({ a, assetIdx }) => ({
        assetIdx,
        name: formatTargetName(a),
        value: a.track?.value ?? 0,
        max: a.track?.max ?? 5,
        battered: a.battered,
        cursed: a.cursed,
      }))
  );

  const companions = computed<ISufferTarget[]>(() =>
    campaign.data.character.assets
      .map((a, assetIdx) => ({ a, assetIdx }))
      .filter(({ a }) => isCompanionAsset(a))
      .map(({ a, assetIdx }) => ({
        assetIdx,
        name: formatTargetName(a),
        value: a.track?.value ?? 0,
        max: a.track?.max ?? 4,
      }))
  );

  watch(
    () => vehicles.value.length,
    (len) => {
      if (selectedVehicleIdx.value >= len) selectedVehicleIdx.value = 0;
    }
  );

  watch(
    () => companions.value.length,
    (len) => {
      if (selectedCompanionIdx.value >= len) selectedCompanionIdx.value = 0;
    }
  );

  const hasImpact = (category: string, name: string): boolean => {
    const list = campaign.data.character.impacts[category];
    return Boolean(list?.some((i) => i.name === name && i.marked));
  };

  const activeImpacts = computed(() => ({
    wounded: hasImpact('Misfortunes', 'Wounded'),
    permanentlyHarmed: hasImpact('Lasting Effects', 'Permanently Harmed'),
    shaken: hasImpact('Misfortunes', 'Shaken'),
    traumatized: hasImpact('Lasting Effects', 'Traumatized'),
    unprepared: hasImpact('Misfortunes', 'Unprepared'),
    battered: hasImpact('Current Vehicle', 'Battered'),
    cursed: hasImpact('Current Vehicle', 'Cursed'),
  }));

  const activeSufferAlert = computed<ICombatAlert | null>(
    () => currentEntry.value?.alerts.find((a) => a.type === 'suffer' && !a.resolved) ?? null
  );

  const burnPreview = computed<Outcome | null>(() => {
    const e = currentEntry.value;
    if (!e) return null;
    return previewBurnOutcome(e.roll, e.outcome, campaign.data.character.tracks.momentum.value, {
      progressRoll: e.progressRoll,
      burnt: e.burnt,
    });
  });

  const adjustMeter = (meter: MeterKey, delta: number): void => {
    const tr = campaign.data.character.tracks[meter];
    const maxVal = meter === 'health' ? getEffectiveMaxHealth(campaign.data.character) : tr.max;
    tr.value = Math.max(tr.min, Math.min(maxVal, tr.value + delta));
  };

  const adjustMomentum = (delta: number): void => {
    const tr = campaign.data.character.tracks.momentum;
    tr.value = Math.max(tr.min, Math.min(tr.max, tr.value + delta));
  };

  const adjustAssetTrack = (assetIdx: number, delta: number): void => {
    const asset = campaign.data.character.assets[assetIdx];
    if (!asset?.track) return;
    asset.track.value = Math.max(asset.track.min, Math.min(asset.track.max, asset.track.value + delta));
  };

  const captureSnapshot = (): ICombatSnapshot => ({
    inControl: combat.value.inControl,
    momentumValue: campaign.data.character.tracks.momentum.value,
    health: campaign.data.character.tracks.health.value,
    spirit: campaign.data.character.tracks.spirit.value,
    supply: campaign.data.character.tracks.supply.value,
    pendingNextMoveBonus: pendingNextMoveBonus.value,
    objectivesBoxes: combat.value.objectives.map((o) => [...o.boxes]),
    assetTracks: campaign.data.character.assets.reduce<
      Array<{ idx: number; value: number; battered?: boolean; cursed?: boolean }>
    >((acc, a, idx) => {
      if (a.track) {
        acc.push({ idx, value: a.track.value, battered: a.battered, cursed: a.cursed });
      }
      return acc;
    }, []),
    impacts: cloneImpacts(campaign.data.character.impacts),
    vowsCount: campaign.data.character.vows.length,
  });

  const restoreSnapshot = (snap: ICombatSnapshot): void => {
    combat.value.inControl = snap.inControl;
    campaign.data.character.tracks.health.value = snap.health;
    campaign.data.character.tracks.spirit.value = snap.spirit;
    campaign.data.character.tracks.supply.value = snap.supply;
    pendingNextMoveBonus.value = snap.pendingNextMoveBonus;

    snap.objectivesBoxes.forEach((boxes, idx) => {
      const obj = combat.value.objectives[idx];
      if (obj) obj.boxes = [...boxes];
    });

    snap.assetTracks.forEach((tSnap) => {
      const asset = campaign.data.character.assets[tSnap.idx];
      if (asset?.track) asset.track.value = tSnap.value;
      if (asset) {
        if (tSnap.battered !== undefined) asset.battered = tSnap.battered;
        if (tSnap.cursed !== undefined) asset.cursed = tSnap.cursed;
      }
    });

    if (campaign.data.character.vows.length > snap.vowsCount) {
      campaign.data.character.vows.splice(0, campaign.data.character.vows.length - snap.vowsCount);
    }

    campaign.data.character.impacts = cloneImpacts(snap.impacts);
    recalculateMomentumLimits(campaign.data.character);
    campaign.data.character.tracks.momentum.value = snap.momentumValue;
  };

  const applyEffects = (effects: CombatEffect[]): void => {
    for (const fx of effects) {
      switch (fx.type) {
        case 'momentum':
          adjustMomentum(fx.delta);
          break;
        case 'momentumReset':
          campaign.data.character.tracks.momentum.value = +campaign.data.character.tracks.momentum.reset;
          break;
        case 'control':
          combat.value.inControl = fx.value;
          break;
        case 'progress': {
          const obj = combat.value.objectives[fx.objectiveIdx];
          if (obj) {
            const ticks = Math.round((Difficulty[obj.difficulty]?.mark || 1) * 4 * fx.marks);
            markObjectiveTicks(obj, ticks);
          }
          break;
        }
        case 'meter':
          adjustMeter(fx.meter, fx.delta);
          break;
        case 'assetTrack':
          adjustAssetTrack(fx.assetIdx, fx.delta);
          break;
        case 'impact': {
          const list = campaign.data.character.impacts[fx.category];
          const item = list?.find((i) => i.name === fx.name);
          if (item) item.marked = fx.value;
          if (fx.assetIdx !== undefined) {
            const asset = campaign.data.character.assets[fx.assetIdx];
            if (asset) {
              if (fx.name === 'Battered') asset.battered = fx.value;
              if (fx.name === 'Cursed') asset.cursed = fx.value;
            }
          }
          recalculateMomentumLimits(campaign.data.character);
          break;
        }
        case 'nextMoveBonus':
          pendingNextMoveBonus.value += fx.value;
          break;
        case 'objective':
          break;
        case 'extremeVow': {
          const vow = NewProgressTrack(t(fx.nameKey));
          vow.difficulty = 4;
          campaign.data.character.vows.unshift(vow);
          break;
        }
      }
    }
  };

  const pushEntry = (entry: ICombatLogEntry): void => {
    if (currentEntry.value) {
      history.value = [currentEntry.value, ...history.value].slice(0, 8);
    }
    currentEntry.value = entry;
  };

  const writeJournal = (html: string): void => {
    if (logToJournal.value) {
      campaign.appendToJournal(0, html);
    }
  };

  const toggleControl = (): void => {
    combat.value.inControl = !combat.value.inControl;
  };

  const addObjective = (name: string, difficulty: number): void => {
    const track = NewProgressTrack();
    track.name = name.trim() || t('combat.defaultObjectiveName');
    track.difficulty = difficulty;
    combat.value.objectives.unshift(track);
    targetObjectiveIdx.value = 0;
  };

  const removeObjective = (idx: number): void => {
    combat.value.objectives.splice(idx, 1);
  };

  const updateObjective = (idx: number, val: IProgressTrack): void => {
    combat.value.objectives[idx] = val;
  };

  const setTargetObjective = (idx: number): void => {
    targetObjectiveIdx.value = idx;
  };

  const addTensionClock = (segments: 4 | 6, mode: TensionClockMode = 'onFailOrWeak', name?: string): void => {
    ensureCombatExtras();
    const clock: ICombatTensionClock = {
      id: uid(),
      name: (name || '').trim() || t('combat.tension.defaultName'),
      segments,
      filled: 0,
      mode,
    };
    combat.value.tensionClocks?.unshift(clock);
  };

  const removeTensionClock = (id: string): void => {
    if (!combat.value.tensionClocks) return;
    const idx = combat.value.tensionClocks.findIndex((c) => c.id === id);
    if (idx >= 0) combat.value.tensionClocks.splice(idx, 1);
  };

  const advanceTensionClock = (id: string, delta: number): void => {
    const clock = combat.value.tensionClocks?.find((c) => c.id === id);
    if (!clock) return;
    clock.filled = Math.max(0, Math.min(clock.segments, clock.filled + delta));
  };

  const updateTensionClockMode = (id: string, mode: TensionClockMode): void => {
    const clock = combat.value.tensionClocks?.find((c) => c.id === id);
    if (!clock) return;
    clock.mode = mode;
  };

  const addFoe = (name: string, rank: number, disposition = ''): void => {
    ensureCombatExtras();
    combat.value.foes?.unshift({
      name: name.trim() || t('combat.foes.defaultName'),
      rank,
      disposition: disposition.trim(),
      notes: '',
    });
  };

  const removeFoe = (idx: number): void => {
    combat.value.foes?.splice(idx, 1);
  };

  const updateFoe = (idx: number, foe: ICombatFoe): void => {
    if (!combat.value.foes) return;
    combat.value.foes[idx] = foe;
  };

  const clearTransientCondition = (cond: keyof ITransientConditions): void => {
    if (!combat.value.transientConditions) return;
    combat.value.transientConditions[cond] = false;
  };

  const processTensionClocksOnAction = (outcome: Outcome, notes: INote[], alerts: ICombatAlert[]): void => {
    const clocks = combat.value.tensionClocks || [];
    for (const clock of clocks) {
      if (clock.filled >= clock.segments) continue;
      let shouldAdvance = false;
      let d6Roll: number | null = null;
      if (clock.mode === 'onFailOrWeak' && (outcome === 'Miss' || outcome === 'Weak Hit')) {
        shouldAdvance = true;
      } else if (clock.mode === 'rollEachAction') {
        d6Roll = d(6);
        shouldAdvance = d6Roll <= 3;
      }
      if (shouldAdvance) {
        clock.filled = Math.min(clock.segments, clock.filled + 1);
        notes.push({
          label: {
            key: d6Roll !== null ? 'combat.tension.rolledAdvanceNote' : 'combat.tension.advancedNote',
            params: { name: clock.name, roll: d6Roll ?? 0, filled: clock.filled, segments: clock.segments },
          },
          tone: 'warning',
          icon: 'mdi-clock-alert-outline',
        });
        if (clock.filled >= clock.segments) {
          alerts.push({
            id: uid(),
            type: 'warning',
            message: { key: 'combat.tension.fullAlert', params: { name: clock.name } },
            resolved: false,
          });
        }
      }
    }
  };

  const rollCombatMove = (moveId: CombatMoveId, stat: StatKey): void => {
    const statVal = campaign.data.character.stats[stat];
    const momentum = campaign.data.character.tracks.momentum.value;
    const effectiveAdds = (Number(combatAdds.value) || 0) + pendingNextMoveBonus.value;
    combatAdds.value = 0;
    pendingNextMoveBonus.value = 0;

    const res = moveRoll(statVal, effectiveAdds, momentum);
    const outcome = res.result as Outcome;
    const objIdx = combat.value.objectives.length > 0 ? targetObjectiveIdx.value : -1;
    const parts = buildCombatOutcome(moveId, outcome, { objectiveIdx: objIdx });

    preOutcomeSnapshot.value = captureSnapshot();
    applyEffects(parts.autoEffects);
    processTensionClocksOnAction(outcome, parts.notes, parts.alerts);

    const entry: ICombatLogEntry = {
      id: uid(),
      kind: 'combat',
      moveId,
      createdAt: Date.now(),
      stat,
      baseValue: statVal,
      adds: effectiveAdds,
      targetName: objIdx >= 0 ? combat.value.objectives[objIdx]?.name : undefined,
      objectiveIdx: objIdx >= 0 ? objIdx : undefined,
      roll: res,
      outcome,
      burnt: false,
      costEffects: [],
      autoEffects: parts.autoEffects,
      choices: parts.choices,
      alerts: parts.alerts,
      notes: parts.notes,
    };
    pushEntry(entry);

    const matchStr = res.challenge.match ? ` (${t('roll.outcomes.withMatch')})` : '';
    writeJournal(
      `<div class="note roll"><b>[${t(`combat.moveTitles.${moveId}`)} (${t(`stats.${stat}`)}): ${t(
        `roll.outcomes.${outcome}`
      )}${matchStr} — ${res.action.score} vs ${res.challenge.die1.roll} | ${res.challenge.die2.roll}]</b>&nbsp;</div>`
    );
  };

  const triggerSufferMove = (
    moveId: SufferMoveId,
    severity: Severity,
    explicitAssetIdx?: number,
    options: { rollToResist?: boolean } = {}
  ): void => {
    if (activeSufferAlert.value) {
      activeSufferAlert.value.resolved = true;
      activeSufferAlert.value.resolvedBy = { key: `combat.moveTitles.${moveId}` };
    }

    const objIdx = combat.value.objectives.length > 0 ? targetObjectiveIdx.value : -1;
    const char = campaign.data.character;

    let before = 0;
    let min = 0;
    let impacted = false;
    let targetName: string | undefined;
    let assetIdx = explicitAssetIdx;
    let stat: StatKey | undefined;

    if (moveId === 'endureHarm') {
      before = char.tracks.health.value;
      min = char.tracks.health.min;
      impacted = activeImpacts.value.wounded;
      stat = 'iron';
    } else if (moveId === 'endureStress') {
      before = char.tracks.spirit.value;
      min = char.tracks.spirit.min;
      impacted = activeImpacts.value.shaken;
      stat = 'heart';
    } else if (moveId === 'sacrificeResources') {
      before = char.tracks.supply.value;
      min = char.tracks.supply.min;
      impacted = activeImpacts.value.unprepared;
    } else if (moveId === 'loseMomentum') {
      before = char.tracks.momentum.value;
      min = char.tracks.momentum.min;
    } else if (moveId === 'withstandDamage') {
      const target =
        (assetIdx !== undefined ? vehicles.value.find((v) => v.assetIdx === assetIdx) : undefined) ??
        vehicles.value[selectedVehicleIdx.value];
      if (!target) return;
      assetIdx = target.assetIdx;
      before = target.value;
      min = char.assets[assetIdx]?.track?.min ?? 0;
      impacted = Boolean(target.battered || activeImpacts.value.battered);
      targetName = target.name;
    } else if (moveId === 'companionHit') {
      const target =
        (assetIdx !== undefined ? companions.value.find((c) => c.assetIdx === assetIdx) : undefined) ??
        companions.value[selectedCompanionIdx.value];
      if (!target) return;
      assetIdx = target.assetIdx;
      before = target.value;
      min = char.assets[assetIdx]?.track?.min ?? 0;
      targetName = target.name;
    }

    const ctx = {
      severity,
      before,
      min,
      assetIdx,
      impacted,
      unprepared: activeImpacts.value.unprepared,
      objectiveIdx: objIdx,
    };
    const cost = buildSufferCost(moveId, ctx);
    applyEffects(cost.costEffects);

    // No-roll suffer moves
    if (moveId === 'sacrificeResources' || moveId === 'loseMomentum') {
      const parts = buildNoRollSuffer(moveId, { ...ctx, ...cost });
      preOutcomeSnapshot.value = captureSnapshot();
      applyEffects(parts.autoEffects);

      pushEntry({
        id: uid(),
        kind: 'suffer',
        moveId,
        createdAt: Date.now(),
        meterAfterCost: cost.after,
        severity,
        targetName,
        objectiveIdx: objIdx >= 0 ? objIdx : undefined,
        burnt: false,
        costEffects: cost.costEffects,
        autoEffects: parts.autoEffects,
        choices: parts.choices,
        alerts: parts.alerts,
        notes: parts.notes,
      });

      writeJournal(
        `<div class="note roll"><b>[${t(`combat.moveTitles.${moveId}`)} (-${severity})]</b>&nbsp;</div>`
      );
      return;
    }

    // Optional bypass when meter remains > 0 after applying cost
    if (cost.after > 0 && options.rollToResist === false) {
      preOutcomeSnapshot.value = captureSnapshot();
      pushEntry({
        id: uid(),
        kind: 'suffer',
        moveId,
        createdAt: Date.now(),
        meterAfterCost: cost.after,
        acceptedWithoutRoll: true,
        severity,
        targetName,
        objectiveIdx: objIdx >= 0 ? objIdx : undefined,
        assetIdx,
        burnt: false,
        costEffects: cost.costEffects,
        autoEffects: [],
        choices: [],
        alerts: [],
        notes: [{ label: { key: 'combat.suffer.acceptedNoRollNote' }, tone: 'info', icon: 'mdi-check' }],
      });

      writeJournal(
        `<div class="note roll"><b>[${t(`combat.moveTitles.${moveId}`)} (-${severity}): ${t(
          'combat.suffer.acceptedNoRollJournal'
        )}]</b>&nbsp;</div>`
      );
      return;
    }

    // Rolled suffer moves (mandatory when cost.after <= 0)
    let baseVal = cost.after;
    let baseLabel = { key: 'combat.suffer.integrity' };
    if (moveId === 'endureHarm') {
      const iron = char.stats.iron;
      baseVal = Math.max(cost.after, iron);
      baseLabel = cost.after >= iron ? { key: 'character.health' } : { key: 'stats.iron' };
    } else if (moveId === 'endureStress') {
      const heart = char.stats.heart;
      baseVal = Math.max(cost.after, heart);
      baseLabel = cost.after >= heart ? { key: 'character.spirit' } : { key: 'stats.heart' };
    } else if (moveId === 'companionHit') {
      baseLabel = { key: 'combat.suffer.companionHealth' };
    }

    const res = moveRoll(baseVal, 0, char.tracks.momentum.value);
    const outcome = res.result as Outcome;
    const parts = buildSufferOutcome(moveId, outcome, {
      ...ctx,
      after: cost.after,
      match: res.challenge.match,
    });

    preOutcomeSnapshot.value = captureSnapshot();
    applyEffects(parts.autoEffects);

    pushEntry({
      id: uid(),
      kind: 'suffer',
      moveId,
      createdAt: Date.now(),
      stat,
      base: baseLabel,
      baseValue: baseVal,
      meterAfterCost: cost.after,
      adds: 0,
      severity,
      targetName,
      objectiveIdx: objIdx >= 0 ? objIdx : undefined,
      assetIdx,
      roll: res,
      outcome,
      burnt: false,
      costEffects: cost.costEffects,
      autoEffects: parts.autoEffects,
      choices: parts.choices,
      alerts: parts.alerts,
      notes: parts.notes,
    });

    const matchStr = res.challenge.match ? ` (${t('roll.outcomes.withMatch')})` : '';
    writeJournal(
      `<div class="note roll"><b>[${t(`combat.moveTitles.${moveId}`)} (-${severity}): ${t(
        `roll.outcomes.${outcome}`
      )}${matchStr} — ${res.action.score} vs ${res.challenge.die1.roll} | ${res.challenge.die2.roll}]</b>&nbsp;</div>`
    );
  };

  const takeDecisiveAction = (objectiveIdx: number): void => {
    const obj = combat.value.objectives[objectiveIdx];
    if (!obj) return;
    const score = obj.boxes.filter((b) => b === 4).length;
    const res = moveRoll(0, 0, 0, score);
    const rawOutcome = res.result as Outcome;
    const finalOutcome = decisiveOutcome(rawOutcome, combat.value.inControl, res.challenge.match);
    const downgradedFrom = finalOutcome !== rawOutcome ? rawOutcome : undefined;

    const parts = buildDecisiveOutcome(finalOutcome, objectiveIdx);
    preOutcomeSnapshot.value = captureSnapshot();
    applyEffects(parts.autoEffects);

    pushEntry({
      id: uid(),
      kind: 'objective',
      moveId: 'takeDecisiveAction',
      createdAt: Date.now(),
      base: { key: 'challenges.progress' },
      baseValue: score,
      targetName: obj.name,
      objectiveIdx,
      roll: res,
      outcome: finalOutcome,
      downgradedFrom,
      progressRoll: true,
      burnt: false,
      costEffects: [],
      autoEffects: parts.autoEffects,
      choices: parts.choices,
      alerts: parts.alerts,
      notes: parts.notes,
    });

    const matchStr = res.challenge.match ? ` (${t('roll.outcomes.withMatch')})` : '';
    writeJournal(
      `<div class="note progressroll"><b>[${t('combat.decisiveAction')}: ${obj.name} — ${t(
        `roll.outcomes.${finalOutcome}`
      )}${matchStr} (${res.action.score} vs ${res.challenge.die1.roll} | ${res.challenge.die2.roll})]</b>&nbsp;</div>`
    );
  };

  const faceDefeat = (objectiveIdx: number): void => {
    const obj = combat.value.objectives[objectiveIdx];
    if (!obj) return;
    const parts = buildFaceDefeat(objectiveIdx);
    preOutcomeSnapshot.value = captureSnapshot();
    applyEffects(parts.autoEffects);

    pushEntry({
      id: uid(),
      kind: 'objective',
      moveId: 'faceDefeat',
      createdAt: Date.now(),
      targetName: obj.name,
      objectiveIdx,
      burnt: false,
      costEffects: [],
      autoEffects: parts.autoEffects,
      choices: parts.choices,
      alerts: parts.alerts,
      notes: parts.notes,
    });

    writeJournal(`<div class="note roll"><b>[${t('combat.faceDefeat')}: ${obj.name}]</b>&nbsp;</div>`);
  };

  const selectChoice = (groupId: string, optionId: string): void => {
    const entry = currentEntry.value;
    if (!entry) return;
    const group = entry.choices.find((g) => g.id === groupId);
    if (!group) return;
    const option = group.options.find((o) => o.id === optionId);
    if (!option || option.disabled || group.selected.includes(optionId) || group.selected.length >= group.picks) {
      return;
    }

    group.selected.push(optionId);
    applyEffects(option.effects);

    if (option.oracle) {
      const roll = d(100);
      const res = oracle.rollDetailed(ORACLE_IDS[option.oracle], roll);
      const followUp = interpretThresholdOracle(option.oracle, roll, entry.assetIdx);
      if (followUp?.condition) {
        ensureCombatExtras();
        if (combat.value.transientConditions) {
          combat.value.transientConditions[followUp.condition] = true;
        }
      }
      group.oracleResult = { table: option.oracle, roll, text: res.result, followUp };
      writeJournal(`<div class="note oracle"><b>[${t(option.label.key)}: ${roll} — ${res.result}]</b>&nbsp;</div>`);
    }

    // Dynamic threshold trigger if picking "Suffer -1 additional" drops meter to 0
    if (
      entry.kind === 'suffer' &&
      !entry.choices.some((g) => g.id === 'threshold') &&
      (entry.moveId === 'endureHarm' || entry.moveId === 'endureStress' || entry.moveId === 'withstandDamage')
    ) {
      const meterAfter =
        entry.moveId === 'endureHarm'
          ? campaign.data.character.tracks.health.value
          : entry.moveId === 'endureStress'
            ? campaign.data.character.tracks.spirit.value
            : entry.assetIdx !== undefined
              ? campaign.data.character.assets[entry.assetIdx]?.track?.value ?? 1
              : 1;
      if (meterAfter <= 0) {
        const impacted =
          entry.moveId === 'endureHarm'
            ? activeImpacts.value.wounded
            : entry.moveId === 'endureStress'
              ? activeImpacts.value.shaken
              : Boolean(
                  (entry.assetIdx !== undefined && campaign.data.character.assets[entry.assetIdx]?.battered) ||
                    activeImpacts.value.battered
                );
        const threshold = buildThresholdGroup(entry.moveId, { impacted, assetIdx: entry.assetIdx });
        if (threshold) entry.choices.push(threshold);
      }
    }

    if (option.redirectSuffer) {
      entry.alerts.push({
        id: uid(),
        type: 'suffer',
        severity: option.redirectSuffer.severity,
        exclude: option.redirectSuffer.exclude,
        message: { key: 'combat.alerts.suffer', params: { n: option.redirectSuffer.severity } },
        resolved: false,
      });
    }
  };

  const markFollowUpDone = (groupId?: string): void => {
    const entry = currentEntry.value;
    if (!entry) return;
    entry.choices.forEach((g) => {
      if ((!groupId || g.id === groupId) && g.oracleResult?.followUp) {
        g.oracleResult.followUp.done = true;
      }
    });
  };

  const triggerThresholdMove = (moveId: ThresholdMoveId, explicitAssetIdx?: number, groupId?: string): void => {
    markFollowUpDone(groupId);
    const char = campaign.data.character;
    const assetIdx = explicitAssetIdx ?? currentEntry.value?.assetIdx;

    if (moveId === 'overcomeDestruction') {
      const bondsScore = Math.min(10, char.legacies.bonds.boxes.filter((b) => b.ticks >= 4).length);
      const res = moveRoll(0, 0, 0, bondsScore);
      const outcome = res.result as Outcome;
      const parts = buildThresholdMoveOutcome('overcomeDestruction', outcome, assetIdx);
      preOutcomeSnapshot.value = captureSnapshot();
      applyEffects(parts.autoEffects);

      pushEntry({
        id: uid(),
        kind: 'threshold',
        moveId: 'overcomeDestruction',
        createdAt: Date.now(),
        base: { key: 'character.bonds' },
        baseValue: bondsScore,
        targetName: assetIdx !== undefined ? formatTargetName(char.assets[assetIdx]) : undefined,
        assetIdx,
        roll: res,
        outcome,
        progressRoll: true,
        burnt: false,
        costEffects: [],
        autoEffects: parts.autoEffects,
        choices: parts.choices,
        alerts: parts.alerts,
        notes: parts.notes,
      });

      const matchStr = res.challenge.match ? ` (${t('roll.outcomes.withMatch')})` : '';
      writeJournal(
        `<div class="note progressroll"><b>[${t('combat.moveTitles.overcomeDestruction')}: ${t(
          `roll.outcomes.${outcome}`
        )}${matchStr} (${res.action.score} vs ${res.challenge.die1.roll} | ${res.challenge.die2.roll})]</b>&nbsp;</div>`
      );
      return;
    }

    const heartVal = char.stats.heart;
    const momentum = char.tracks.momentum.value;
    const res = moveRoll(heartVal, 0, momentum);
    const outcome = res.result as Outcome;
    const parts = buildThresholdMoveOutcome(moveId, outcome, assetIdx);
    preOutcomeSnapshot.value = captureSnapshot();
    applyEffects(parts.autoEffects);

    pushEntry({
      id: uid(),
      kind: 'threshold',
      moveId,
      createdAt: Date.now(),
      stat: 'heart',
      baseValue: heartVal,
      adds: 0,
      roll: res,
      outcome,
      burnt: false,
      costEffects: [],
      autoEffects: parts.autoEffects,
      choices: parts.choices,
      alerts: parts.alerts,
      notes: parts.notes,
    });

    const matchStr = res.challenge.match ? ` (${t('roll.outcomes.withMatch')})` : '';
    writeJournal(
      `<div class="note roll"><b>[${t(`combat.moveTitles.${moveId}`)} (${t('stats.heart')}): ${t(
        `roll.outcomes.${outcome}`
      )}${matchStr} — ${res.action.score} vs ${res.challenge.die1.roll} | ${res.challenge.die2.roll}]</b>&nbsp;</div>`
    );
  };

  const markVehicleCursed = (explicitAssetIdx?: number, groupId?: string): void => {
    markFollowUpDone(groupId);
    const assetIdx = explicitAssetIdx ?? currentEntry.value?.assetIdx ?? vehicles.value[selectedVehicleIdx.value]?.assetIdx;
    applyEffects([{ type: 'impact', category: 'Current Vehicle', name: 'Cursed', value: true, assetIdx }]);
    if (currentEntry.value) {
      currentEntry.value.autoEffects.push({
        type: 'impact',
        category: 'Current Vehicle',
        name: 'Cursed',
        value: true,
        assetIdx,
      });
    }
  };

  const rollAlertOracle = (alertId: string): void => {
    const entry = currentEntry.value;
    if (!entry) return;
    const alert = entry.alerts.find((a) => a.id === alertId);
    if (!alert?.oracle) return;

    const num = d(100);
    const res = oracle.rollDetailed(ORACLE_IDS[alert.oracle], num);
    alert.oracleResult = { table: alert.oracle, roll: num, text: res.result };

    if (alert.oracle === 'takeDecisiveAction' && !alert.resolved) {
      alert.resolved = true;
      const followUp = buildDecisiveTableFollowUp(num);
      entry.alerts.push(...followUp.alerts);
      entry.choices.push(...followUp.choices);
    }

    writeJournal(`<div class="note oracle"><b>[d100 (${num}): ${res.result}]</b>&nbsp;</div>`);
  };

  const triggerContaminationSuffer = (rank: 1 | 2 | 3 | 4 | 5, protectedSteps = 0): void => {
    const char = campaign.data.character;
    if (!char.contamination) char.contamination = NewContaminationTrack();
    char.contamination.difficulty = rank;
    char.contamination.protectedSteps = protectedSteps as 0 | 2 | 3;

    const effRank =
      protectedSteps > 0 ? (rank === 5 ? Math.max(1, rank - protectedSteps) : Math.max(0, rank - protectedSteps)) : rank;
    const ticks = effRank === 0 ? 0 : CONTAMINATION_TICKS[effRank] || 1;
    const res = addContaminationTicks(char, ticks);

    if (activeSufferAlert.value) {
      activeSufferAlert.value.resolved = true;
      activeSufferAlert.value.resolvedBy = { key: 'combat.moveTitles.endureContamination' };
    }

    const notes: INote[] = [];
    if (ticks === 0) {
      notes.push({
        label: { key: 'combat.suffer.acceptedNoRollNote' },
        tone: 'positive',
        icon: 'mdi-shield-check',
      });
    }

    const alerts: ICombatAlert[] = [];
    if (res.cellularCollapseTriggered) {
      alerts.push({
        id: uid(),
        type: 'warning',
        message: { key: 'combat.alerts.suffer', params: { n: 5 } },
        resolved: false,
      });
    }

    preOutcomeSnapshot.value = captureSnapshot();
    pushEntry({
      id: uid(),
      kind: 'suffer',
      moveId: 'endureContamination',
      createdAt: Date.now(),
      adds: ticks,
      targetName: `${t(`tracks.difficulty.${rank}`)} (+${ticks}m${res.overflowCount > 0 ? `, +${res.overflowCount}X` : ''})`,
      burnt: false,
      costEffects: [],
      autoEffects: [],
      choices: [],
      alerts,
      notes,
    });

    if (res.canChooseGhoulMetabolism) {
      const ghoulAsset = findCharacterAsset(char, GHOUL_ASSET_ID);
      Dialog.create({
        title: '☢ Metabolismo Irradiado (Ghoul — 1×/cena)',
        message: 'A barra de Contaminação encheu! Deseja usar Metabolismo Irradiado para recuperar +1 Saúde em vez de sofrer +1 Bloqueio (X)?',
        ok: { label: 'Usar Metabolismo (+1 Saúde)', color: 'positive', flat: true },
        cancel: { label: 'Aceitar +1 Bloqueio (X)', color: 'negative', flat: true },
        persistent: true,
      })
        .onOk(() => {
          if (ghoulAsset) ghoulAsset.ghoulMetabolismUsed = true;
          const maxH = getEffectiveMaxHealth(char);
          char.tracks.health.value = Math.min(maxH, char.tracks.health.value + 1);
          writeJournal('<div class="note roll"><b>[☢ Metabolismo Irradiado]</b> +1 Saúde recuperada ao estourar Contaminação.</div>');
        })
        .onCancel(() => {
          if (char.contamination) {
            char.contamination.blocks = Math.min(5, char.contamination.blocks + 1);
            clampHealthToContamination(char);
          }
        });
    }

    if (res.cellularCollapseTriggered) {
      const isGhoul = Boolean(findCharacterAsset(char, GHOUL_ASSET_ID));
      const title = isGhoul ? '☣ SURTO FERAL (5/5 Bloqueios X)' : '☣ COLAPSO CELULAR (5/5 Bloqueios X)';
      const message = isGhoul
        ? 'Sua Contaminação atingiu 5 Bloqueios (X). Role +Coração para resistir ao Surto Feral!'
        : 'Sua Contaminação atingiu 5 Bloqueios (X). Role +Ferro ou +Coração para resistir ao Colapso Celular!';
      const runCollapseRoll = (statKey: 'iron' | 'heart', statLabel: string) => {
        const r = moveRoll(char.stats[statKey], 0, char.tracks.momentum.value);
        const testName = isGhoul ? 'Surto Feral' : 'Colapso Celular';
        writeJournal(
          `<div class="note roll"><b>[${testName} (+${statLabel}): ${r.result} — ${r.action.score} vs ${r.challenge.die1.roll} | ${r.challenge.die2.roll}]</b>&nbsp;</div>`
        );
      };
      Dialog.create({
        title,
        message,
        ok: { label: 'Rolar +Coração', color: 'primary', flat: true },
        cancel: isGhoul ? { label: 'Fechar', flat: true } : { label: 'Rolar +Ferro', color: 'warning', flat: true },
      })
        .onOk(() => runCollapseRoll('heart', 'Coração'))
        .onCancel(() => {
          if (!isGhoul) runCollapseRoll('iron', 'Ferro');
        });
    }

    writeJournal(
      `<div class="note roll"><b>[${t('combat.moveTitles.endureContamination')} (${t(`tracks.difficulty.${rank}`)}): +${ticks} marca(s)${
        res.overflowCount > 0 ? `, +${res.overflowCount} Bloqueio(s) X` : ''
      }]</b>&nbsp;</div>`
    );
  };

  const triggerPayThePriceTwist = (alertId: string): void => {
    const entry = currentEntry.value;
    if (!entry) return;
    const alert = entry.alerts.find((a) => a.id === alertId);
    if (!alert) return;

    const res = runStructure('estruturas/exploracao/reviravolta-pagar-o-preco', {
      weirdnessMode: campaign.data.weirdnessMode ?? 'padrao',
    });
    if (!res) return;

    const weirdnessTxt =
      res.weirdness?.triggered && res.weirdness.text ? `☢ BIZARRICE (d10: ${res.weirdness.roll}): ${res.weirdness.text}` : undefined;
    alert.structureTwist = {
      narrative: res.narrative,
      weirdness: weirdnessTxt,
    };
    alert.resolved = true;

    writeJournal(
      `<div class="note oracle"><b>[⚡ Reviravolta — Pagar o Preço]</b> ${res.narrative}${
        weirdnessTxt ? `<br/><i>${weirdnessTxt}</i>` : ''
      }</div>`
    );
  };

  const burnMomentum = (): void => {
    const entry = currentEntry.value;
    if (!entry || !entry.roll || !burnPreview.value) return;

    const momBefore = campaign.data.character.tracks.momentum.value;
    const prevOutcome = entry.outcome;
    const prevScore = entry.roll.action.score;

    if (preOutcomeSnapshot.value) {
      restoreSnapshot(preOutcomeSnapshot.value);
    }

    entry.originalScore = prevScore;
    entry.originalOutcome = prevOutcome;
    entry.roll.action.score = momBefore;
    entry.roll = updateResults(entry.roll);
    entry.outcome = entry.roll.result as Outcome;
    entry.burnt = true;

    campaign.data.character.tracks.momentum.value = +campaign.data.character.tracks.momentum.reset;
    preOutcomeSnapshot.value = captureSnapshot();

    const parts =
      entry.kind === 'combat'
        ? buildCombatOutcome(entry.moveId as CombatMoveId, entry.outcome, {
            objectiveIdx: entry.objectiveIdx ?? -1,
          })
        : entry.kind === 'threshold'
          ? buildThresholdMoveOutcome(entry.moveId as ThresholdMoveId, entry.outcome, entry.assetIdx)
          : buildSufferOutcome(entry.moveId as SufferMoveId, entry.outcome, {
              severity: entry.severity ?? 1,
              before: 0,
              min: 0,
              after: entry.meterAfterCost ?? entry.baseValue ?? 0,
              assetIdx: entry.assetIdx,
              impacted:
                entry.moveId === 'endureHarm'
                  ? activeImpacts.value.wounded
                  : entry.moveId === 'endureStress'
                    ? activeImpacts.value.shaken
                    : entry.moveId === 'withstandDamage'
                      ? activeImpacts.value.battered
                      : false,
              objectiveIdx: entry.objectiveIdx ?? -1,
              match: entry.roll.challenge.match,
            });

    entry.autoEffects = parts.autoEffects;
    entry.choices = parts.choices;
    entry.alerts = parts.alerts;
    entry.notes = parts.notes;
    applyEffects(parts.autoEffects);

    writeJournal(
      `<div class="note roll"><b>[${t('character.burnMomentum')} (${t(`combat.moveTitles.${entry.moveId}`)}): ${t(
        `roll.outcomes.${entry.outcome}`
      )} — ${entry.roll.action.score} vs ${entry.roll.challenge.die1.roll} | ${entry.roll.challenge.die2.roll}]</b>&nbsp;</div>`
    );
  };

  const dismissResult = (): void => {
    if (currentEntry.value) {
      history.value = [currentEntry.value, ...history.value].slice(0, 8);
      currentEntry.value = null;
      preOutcomeSnapshot.value = null;
    }
  };

  return {
    campaign,
    combat,
    logToJournal,
    combatAdds,
    pendingNextMoveBonus,
    targetObjectiveIdx,
    selectedVehicleIdx,
    selectedCompanionIdx,
    currentEntry,
    history,
    vehicles,
    companions,
    activeImpacts,
    activeSufferAlert,
    burnPreview,
    toggleControl,
    addObjective,
    removeObjective,
    updateObjective,
    setTargetObjective,
    addTensionClock,
    removeTensionClock,
    advanceTensionClock,
    updateTensionClockMode,
    addFoe,
    removeFoe,
    updateFoe,
    clearTransientCondition,
    adjustMeter,
    adjustMomentum,
    adjustAssetTrack,
    rollCombatMove,
    triggerSufferMove,
    triggerContaminationSuffer,
    triggerPayThePriceTwist,
    triggerThresholdMove,
    markVehicleCursed,
    takeDecisiveAction,
    faceDefeat,
    selectChoice,
    rollAlertOracle,
    burnMomentum,
    dismissResult,
  };
}
