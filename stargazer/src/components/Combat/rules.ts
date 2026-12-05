/**
 * Combat tab — declarative rules used by the UI to render outcomes.
 *
 * Each builder returns *what* should happen for a given move/outcome (effects, choices,
 * alerts, notes). Nothing here mutates the campaign: `./engine.ts` executes the effects.
 * Source: Ironsworn: Starforged rules + 00.ignore/plano-combate.md.
 */
import { uid } from 'quasar';
import { IRollData } from 'src/components/models';
import {
  CombatEffect,
  CombatMoveId,
  IChoiceGroup,
  IChoiceOption,
  ICombatAlert,
  INote,
  IOracleFollowUp,
  OracleKey,
  Outcome,
  Severity,
  StatKey,
  SufferMoveId,
  ThresholdMoveId,
} from './types';

const ALL_STATS: StatKey[] = ['edge', 'heart', 'iron', 'shadow', 'wits'];

const OUTCOME_RANK: Record<Outcome, number> = {
  Miss: 0,
  'Weak Hit': 1,
  'Strong Hit': 2,
};

/**
 * Computes what outcome burning the given `momentum` would produce on `roll`,
 * or `null` if burning momentum would not strictly improve the outcome.
 * Progress rolls and already-burnt rolls cannot burn momentum.
 */
export const previewBurnOutcome = (
  roll: IRollData | undefined,
  currentOutcome: Outcome | undefined,
  momentum: number,
  options: { progressRoll?: boolean; burnt?: boolean } = {}
): Outcome | null => {
  if (!roll || !currentOutcome || options.progressRoll || options.burnt) return null;
  if (currentOutcome === 'Strong Hit' || momentum <= 0) return null;

  const beats1 = momentum > roll.challenge.die1.roll;
  const beats2 = momentum > roll.challenge.die2.roll;
  const next: Outcome = beats1 && beats2 ? 'Strong Hit' : beats1 || beats2 ? 'Weak Hit' : 'Miss';

  return OUTCOME_RANK[next] > OUTCOME_RANK[currentOutcome] ? next : null;
};

// ---------------------------------------------------------------------------
// Definitions
// ---------------------------------------------------------------------------

export interface ICombatActionDef {
  id: CombatMoveId;
  stats: StatKey[];
  when: 'always' | 'control' | 'badSpot';
  icon: string;
  /** Marks progress on the target objective (UI warns when there is none). */
  needsObjective: boolean;
}

export const COMBAT_ACTIONS: ICombatActionDef[] = [
  { id: 'enterTheFray', stats: ALL_STATS, when: 'always', icon: 'mdi-flag-variant', needsObjective: false },
  { id: 'strike', stats: ['edge', 'iron'], when: 'control', icon: 'mdi-sword', needsObjective: true },
  { id: 'gainGround', stats: ALL_STATS, when: 'control', icon: 'mdi-run-fast', needsObjective: false },
  { id: 'clash', stats: ['edge', 'iron'], when: 'badSpot', icon: 'mdi-sword-cross', needsObjective: true },
  { id: 'reactUnderFire', stats: ALL_STATS, when: 'badSpot', icon: 'mdi-shield-half-full', needsObjective: false },
  { id: 'battle', stats: ALL_STATS, when: 'always', icon: 'mdi-flag-checkered', needsObjective: true },
];

export interface ISufferMoveDef {
  id: SufferMoveId;
  icon: string;
  /** i18n key of the resource this move consumes. */
  meterLabel: string;
  /** Stat compared with the meter for the roll: d6 + max(meter, stat). */
  stat?: StatKey;
  rolls: boolean;
  target?: 'vehicle' | 'companion';
}

export const SUFFER_MOVES: ISufferMoveDef[] = [
  { id: 'endureHarm', icon: 'mdi-heart-broken', meterLabel: 'character.health', stat: 'iron', rolls: true },
  { id: 'endureStress', icon: 'mdi-head-flash', meterLabel: 'character.spirit', stat: 'heart', rolls: true },
  { id: 'endureContamination', icon: 'mdi-radioactive', meterLabel: 'character.contamination', rolls: false },
  { id: 'sacrificeResources', icon: 'mdi-package-down', meterLabel: 'character.supply', rolls: false },
  { id: 'loseMomentum', icon: 'mdi-trending-down', meterLabel: 'character.momentum', rolls: false },
  {
    id: 'withstandDamage',
    icon: 'mdi-rocket-launch',
    meterLabel: 'combat.suffer.integrity',
    rolls: true,
    target: 'vehicle',
  },
  { id: 'companionHit', icon: 'mdi-paw', meterLabel: 'combat.suffer.companionHealth', rolls: true, target: 'companion' },
];

export const SEVERITIES: Severity[] = [1, 2, 3];

// ---------------------------------------------------------------------------
// Builders
// ---------------------------------------------------------------------------

export interface IOutcomeParts {
  autoEffects: CombatEffect[];
  choices: IChoiceGroup[];
  alerts: ICombatAlert[];
  notes: INote[];
}

const emptyParts = (): IOutcomeParts => ({ autoEffects: [], choices: [], alerts: [], notes: [] });

const payPrice = (): ICombatAlert => ({
  id: uid(),
  type: 'payPrice',
  message: { key: 'combat.alerts.payThePrice' },
  oracle: 'payThePrice',
  resolved: false,
});

const sufferAlert = (severity: Severity, exclude: SufferMoveId[] = []): ICombatAlert => ({
  id: uid(),
  type: 'suffer',
  severity,
  exclude,
  message: { key: 'combat.alerts.suffer', params: { n: severity } },
  resolved: false,
});

const group = (
  id: string,
  picks: number,
  options: IChoiceOption[],
  required = true,
  variant: IChoiceGroup['variant'] = 'default'
): IChoiceGroup => ({
  id: `${id}-${uid()}`,
  title: { key: picks > 1 ? 'combat.groups.chooseN' : 'combat.groups.chooseOne', params: { n: picks } },
  picks,
  required,
  variant,
  options,
  selected: [],
});

export interface ICombatCtx {
  /** -1 when there is no objective. */
  objectiveIdx: number;
}

const progressOrNote = (parts: IOutcomeParts, marks: number, ctx: ICombatCtx) => {
  if (ctx.objectiveIdx >= 0) {
    parts.autoEffects.push({ type: 'progress', marks, objectiveIdx: ctx.objectiveIdx });
  } else {
    parts.notes.push({ label: { key: 'combat.notes.noObjective' }, tone: 'warning', icon: 'mdi-target' });
  }
};

const gainGroundOptions = (ctx: ICombatCtx): IChoiceOption[] => [
  {
    id: 'progress',
    label: { key: 'combat.choices.markProgress' },
    icon: 'mdi-progress-check',
    tone: 'positive',
    effects: ctx.objectiveIdx >= 0 ? [{ type: 'progress', marks: 1, objectiveIdx: ctx.objectiveIdx }] : [],
    disabled: ctx.objectiveIdx < 0,
    disabledReason: { key: 'combat.notes.noObjective' },
  },
  {
    id: 'momentum',
    label: { key: 'combat.choices.momentumN', params: { n: 2 } },
    icon: 'mdi-fire',
    tone: 'positive',
    effects: [{ type: 'momentum', delta: 2 }],
  },
  {
    id: 'nextBonus',
    label: { key: 'combat.choices.nextMoveBonus' },
    icon: 'mdi-plus-circle',
    tone: 'info',
    effects: [{ type: 'nextMoveBonus', value: 1 }],
  },
];

export const buildCombatOutcome = (moveId: CombatMoveId, outcome: Outcome, ctx: ICombatCtx): IOutcomeParts => {
  const p = emptyParts();
  const fx = p.autoEffects;
  const strong = outcome === 'Strong Hit';
  const weak = outcome === 'Weak Hit';

  switch (moveId) {
    case 'enterTheFray':
      if (strong) {
        fx.push({ type: 'momentum', delta: 2 }, { type: 'control', value: true });
      } else if (weak) {
        p.choices.push(
          group('enterTheFray', 1, [
            {
              id: 'momentum',
              label: { key: 'combat.choices.momentumBadSpot' },
              icon: 'mdi-fire',
              tone: 'warning',
              effects: [
                { type: 'momentum', delta: 2 },
                { type: 'control', value: false },
              ],
            },
            {
              id: 'control',
              label: { key: 'combat.choices.stayInControl' },
              icon: 'mdi-shield-check',
              tone: 'positive',
              effects: [{ type: 'control', value: true }],
            },
          ])
        );
      } else {
        fx.push({ type: 'control', value: false });
        p.alerts.push(payPrice());
      }
      break;

    case 'strike':
      if (strong || weak) progressOrNote(p, 2, ctx);
      fx.push({ type: 'control', value: strong });
      if (!strong && !weak) p.alerts.push(payPrice());
      break;

    case 'gainGround':
      if (strong || weak) {
        fx.push({ type: 'control', value: true });
        const g = group('gainGround', strong ? 2 : 1, gainGroundOptions(ctx));
        p.choices.push(g);
      } else {
        fx.push({ type: 'control', value: false });
        p.alerts.push(payPrice());
      }
      break;

    case 'clash':
      if (strong) {
        progressOrNote(p, 2, ctx);
        fx.push({ type: 'control', value: true });
      } else if (weak) {
        progressOrNote(p, 1, ctx);
        fx.push({ type: 'control', value: false });
        p.alerts.push(payPrice());
      } else {
        fx.push({ type: 'control', value: false });
        p.alerts.push(payPrice());
      }
      break;

    case 'reactUnderFire':
      if (strong) {
        fx.push({ type: 'momentum', delta: 1 }, { type: 'control', value: true });
      } else if (weak) {
        fx.push({ type: 'control', value: false });
        p.alerts.push(sufferAlert(1));
      } else {
        fx.push({ type: 'control', value: false });
        p.alerts.push(payPrice());
      }
      break;

    case 'battle':
      if (strong) {
        fx.push({ type: 'momentum', delta: 2 }, { type: 'control', value: true });
        if (ctx.objectiveIdx >= 0) fx.push({ type: 'objective', objectiveIdx: ctx.objectiveIdx, status: 'achieved' });
      } else if (weak) {
        if (ctx.objectiveIdx >= 0) fx.push({ type: 'objective', objectiveIdx: ctx.objectiveIdx, status: 'achieved' });
        p.alerts.push(payPrice());
      } else {
        if (ctx.objectiveIdx >= 0) fx.push({ type: 'objective', objectiveIdx: ctx.objectiveIdx, status: 'lost' });
        fx.push({ type: 'control', value: false });
        p.alerts.push(payPrice());
      }
      break;
  }
  return p;
};

/** Take Decisive Action: in a bad spot, a strong hit without a match → weak hit, weak hit → miss. */
export const decisiveOutcome = (raw: Outcome, inControl: boolean, match: boolean): Outcome => {
  if (inControl) return raw;
  if (raw === 'Strong Hit' && !match) return 'Weak Hit';
  if (raw === 'Weak Hit') return 'Miss';
  return raw;
};

export const buildDecisiveOutcome = (outcome: Outcome, objectiveIdx: number): IOutcomeParts => {
  const p = emptyParts();
  if (outcome === 'Strong Hit') {
    p.autoEffects.push(
      { type: 'objective', objectiveIdx, status: 'achieved' },
      { type: 'momentum', delta: 1 },
      { type: 'control', value: true }
    );
  } else if (outcome === 'Weak Hit') {
    p.autoEffects.push({ type: 'objective', objectiveIdx, status: 'achieved' });
    p.alerts.push({
      id: uid(),
      type: 'oracle',
      message: { key: 'combat.alerts.decisiveCost' },
      oracle: 'takeDecisiveAction',
      resolved: false,
    });
  } else {
    p.autoEffects.push({ type: 'objective', objectiveIdx, status: 'lost' });
    p.alerts.push(payPrice());
  }
  return p;
};

/** What happens after the Take Decisive Action table is rolled (1–40 suffer -2; 41–100 complication). */
export const buildDecisiveTableFollowUp = (roll: number): IOutcomeParts => {
  const p = emptyParts();
  if (roll <= 40) {
    p.alerts.push(sufferAlert(2));
  }
  p.choices.push({
    ...group(
      'fightContinues',
      1,
      [
        {
          id: 'continues',
          label: { key: 'combat.choices.fightContinues' },
          icon: 'mdi-alert',
          tone: 'negative',
          effects: [{ type: 'control', value: false }],
        },
        {
          id: 'over',
          label: { key: 'combat.choices.fightOver' },
          icon: 'mdi-flag-checkered',
          tone: 'neutral',
          effects: [],
        },
      ],
      false
    ),
    title: { key: 'combat.groups.fightContinues' },
  });
  return p;
};

export const buildFaceDefeat = (objectiveIdx: number): IOutcomeParts => {
  const p = emptyParts();
  p.autoEffects.push({ type: 'objective', objectiveIdx, status: 'lost' });
  p.alerts.push(payPrice());
  return p;
};

// ---------------------------------------------------------------------------
// Suffer moves
// ---------------------------------------------------------------------------

export interface ISufferCtx {
  severity: Severity;
  /** Meter value BEFORE the cost (health, spirit, supply, momentum or asset track). */
  before: number;
  /** Lowest value the meter can reach (0, or -6 for momentum). */
  min: number;
  assetIdx?: number;
  /** Wounded / Shaken / Battered already marked (blocks recovery). */
  impacted: boolean;
  /** Unprepared already marked (Sacrifice Resources). */
  unprepared?: boolean;
  objectiveIdx: number;
}

export interface ISufferCost {
  costEffects: CombatEffect[];
  after: number;
  overflow: number;
}

/** Cost paid before the roll, including overflow to momentum. */
export const buildSufferCost = (moveId: SufferMoveId, ctx: ISufferCtx): ISufferCost => {
  const after = Math.max(ctx.min, ctx.before - ctx.severity);
  const overflow = Math.max(0, ctx.severity - (ctx.before - ctx.min));
  const cost: CombatEffect[] = [];
  const delta = -(ctx.before - after);

  switch (moveId) {
    case 'endureHarm':
      if (delta) cost.push({ type: 'meter', meter: 'health', delta });
      break;
    case 'endureStress':
      if (delta) cost.push({ type: 'meter', meter: 'spirit', delta });
      break;
    case 'sacrificeResources':
      if (delta) cost.push({ type: 'meter', meter: 'supply', delta });
      break;
    case 'loseMomentum':
      if (delta) cost.push({ type: 'momentum', delta });
      return { costEffects: cost, after, overflow: 0 };
    case 'withstandDamage':
    case 'companionHit':
      if (delta && ctx.assetIdx !== undefined) cost.push({ type: 'assetTrack', assetIdx: ctx.assetIdx, delta });
      break;
  }

  // Sacrifice Resources does not overflow: the remaining cost is redirected (see buildNoRollSuffer).
  if (overflow > 0 && moveId !== 'sacrificeResources') {
    cost.push({ type: 'momentum', delta: -overflow, overflow: true });
  }
  return { costEffects: cost, after, overflow };
};

interface IRecoveryLabels {
  recover: string;
  embrace: string;
  trade: string;
  sufferMore: string;
  blockedKey: string;
  impact: { category: string; name: string; labelKey: string };
  lasting?: { category: string; name: string; labelKey: string };
  table?: 'endureHarm' | 'endureStress' | 'withstandDamage';
}

const RECOVERY: Partial<Record<SufferMoveId, IRecoveryLabels>> = {
  endureHarm: {
    recover: 'combat.choices.shakeItOff',
    embrace: 'combat.choices.embracePain',
    trade: 'combat.choices.tradeHealth',
    sufferMore: 'combat.choices.sufferHealth',
    blockedKey: 'combat.notes.blockedByWounded',
    impact: { category: 'Misfortunes', name: 'Wounded', labelKey: 'combat.choices.markWounded' },
    lasting: {
      category: 'Lasting Effects',
      name: 'Permanently Harmed',
      labelKey: 'combat.choices.markPermanentlyHarmed',
    },
    table: 'endureHarm',
  },
  endureStress: {
    recover: 'combat.choices.shakeOffShock',
    embrace: 'combat.choices.embraceDarkness',
    trade: 'combat.choices.tradeSpirit',
    sufferMore: 'combat.choices.sufferSpirit',
    blockedKey: 'combat.notes.blockedByShaken',
    impact: { category: 'Misfortunes', name: 'Shaken', labelKey: 'combat.choices.markShaken' },
    lasting: { category: 'Lasting Effects', name: 'Traumatized', labelKey: 'combat.choices.markTraumatized' },
    table: 'endureStress',
  },
  withstandDamage: {
    recover: 'combat.choices.rerouteSystems',
    embrace: 'combat.choices.holdSteady',
    trade: 'combat.choices.tradeIntegrity',
    sufferMore: 'combat.choices.sufferIntegrity',
    blockedKey: 'combat.notes.blockedByBattered',
    impact: { category: 'Current Vehicle', name: 'Battered', labelKey: 'combat.choices.markBattered' },
    lasting: { category: 'Current Vehicle', name: 'Cursed', labelKey: 'combat.choices.markCursed' },
    table: 'withstandDamage',
  },
  companionHit: {
    recover: 'combat.choices.companionRecover',
    embrace: 'combat.choices.holdSteady',
    trade: 'combat.choices.tradeCompanion',
    sufferMore: 'combat.choices.sufferCompanion',
    blockedKey: '',
    impact: { category: '', name: '', labelKey: '' },
  },
};

const meterEffect = (moveId: SufferMoveId, delta: number, assetIdx?: number): CombatEffect => {
  if (moveId === 'endureHarm') return { type: 'meter', meter: 'health', delta };
  if (moveId === 'endureStress') return { type: 'meter', meter: 'spirit', delta };
  return { type: 'assetTrack', assetIdx: assetIdx ?? -1, delta };
};

/** Outcome of the rolled suffer moves (Endure Harm/Stress, Withstand Damage, Companion Takes a Hit). */
export const buildSufferOutcome = (
  moveId: SufferMoveId,
  outcome: Outcome,
  ctx: ISufferCtx & { after: number; match: boolean }
): IOutcomeParts => {
  const p = emptyParts();
  const r = RECOVERY[moveId];
  if (!r) return p;
  const blockedReason = { key: r.blockedKey };

  if (moveId === 'companionHit') {
    if (outcome === 'Strong Hit') {
      p.autoEffects.push(meterEffect(moveId, 1, ctx.assetIdx));
    } else if (outcome === 'Weak Hit') {
      if (ctx.after > 0) {
        p.choices.push(
          group(
            'companionWeak',
            1,
            [
              {
                id: 'trade',
                label: { key: r.trade },
                icon: 'mdi-swap-horizontal',
                tone: 'info',
                effects: [{ type: 'momentum', delta: -1 }, meterEffect(moveId, 1, ctx.assetIdx)],
              },
              { id: 'pressOn', label: { key: 'combat.choices.pressOn' }, icon: 'mdi-arrow-right', effects: [] },
            ],
            false
          )
        );
      }
    } else {
      p.choices.push(
        group(
          'companionMiss',
          1,
          [
            {
              id: 'more',
              label: { key: r.sufferMore },
              icon: 'mdi-minus-circle',
              tone: 'negative',
              effects: [meterEffect(moveId, -1, ctx.assetIdx)],
            },
            {
              id: 'momentum',
              label: { key: 'combat.choices.loseMomentumN', params: { n: 2 } },
              icon: 'mdi-trending-down',
              tone: 'negative',
              effects: [{ type: 'momentum', delta: -2 }],
            },
          ],
          true,
          'danger'
        )
      );
      if (ctx.after <= 0) {
        p.alerts.push({
          id: uid(),
          type: 'warning',
          message: { key: ctx.match ? 'combat.alerts.companionLethal' : 'combat.alerts.companionOut' },
          resolved: false,
        });
      }
    }
    return p;
  }

  if (outcome === 'Strong Hit') {
    p.choices.push(
      group('sufferStrong', 1, [
        {
          id: 'recover',
          label: { key: r.recover },
          icon: 'mdi-arrow-up-bold',
          tone: 'positive',
          effects: [meterEffect(moveId, 1, ctx.assetIdx)],
          disabled: ctx.impacted,
          disabledReason: blockedReason,
        },
        {
          id: 'embrace',
          label: { key: r.embrace },
          icon: 'mdi-fire',
          tone: 'positive',
          effects: [{ type: 'momentum', delta: 1 }],
        },
      ])
    );
  } else if (outcome === 'Weak Hit') {
    if (!ctx.impacted) {
      p.choices.push(
        group(
          'sufferWeak',
          1,
          [
            {
              id: 'trade',
              label: { key: r.trade },
              icon: 'mdi-swap-horizontal',
              tone: 'info',
              effects: [{ type: 'momentum', delta: -1 }, meterEffect(moveId, 1, ctx.assetIdx)],
            },
            { id: 'pressOn', label: { key: 'combat.choices.pressOn' }, icon: 'mdi-arrow-right', effects: [] },
          ],
          false
        )
      );
    } else {
      p.notes.push({ label: blockedReason, tone: 'warning', icon: 'mdi-bandage' });
    }
  } else {
    p.choices.push(
      group(
        'sufferMiss',
        1,
        [
          {
            id: 'more',
            label: { key: r.sufferMore },
            icon: 'mdi-minus-circle',
            tone: 'negative',
            effects: [meterEffect(moveId, -1, ctx.assetIdx)],
          },
          {
            id: 'momentum',
            label: { key: 'combat.choices.loseMomentumN', params: { n: 2 } },
            icon: 'mdi-trending-down',
            tone: 'negative',
            effects: [{ type: 'momentum', delta: -2 }],
          },
        ],
        true,
        'danger'
      )
    );

    if (ctx.after <= 0) {
      const threshold = buildThresholdGroup(moveId, { impacted: ctx.impacted, assetIdx: ctx.assetIdx });
      if (threshold) p.choices.push(threshold);
    }
  }
  return p;
};

/** Builds the meter-at-0 threshold choice group for rolled suffer moves. */
export const buildThresholdGroup = (
  moveId: SufferMoveId,
  opts: { impacted: boolean; assetIdx?: number }
): IChoiceGroup | null => {
  const r = RECOVERY[moveId];
  if (!r || !r.lasting || !r.table) return null;
  const impactFx = (i: { category: string; name: string }): CombatEffect => ({
    type: 'impact',
    category: i.category,
    name: i.name,
    value: true,
    assetIdx: opts.assetIdx,
  });
  const threshold = group(
    'threshold',
    1,
    [
      {
        id: 'impact',
        label: { key: r.impact.labelKey },
        icon: 'mdi-bandage',
        tone: 'negative',
        effects: [impactFx(r.impact)],
        disabled: opts.impacted,
        disabledReason: { key: 'combat.notes.alreadyMarked' },
      },
      {
        id: 'lasting',
        label: { key: r.lasting.labelKey },
        icon: 'mdi-skull-crossbones',
        tone: 'negative',
        effects: [impactFx(r.lasting)],
      },
      {
        id: 'table',
        label: { key: `combat.choices.rollTable.${r.table}` },
        icon: 'mdi-dice-multiple',
        tone: 'warning',
        effects: [],
        oracle: r.table,
      },
    ],
    true,
    'threshold'
  );
  threshold.title = { key: 'combat.groups.threshold' };
  threshold.hint = { key: `combat.groups.thresholdHint.${moveId}` };
  return threshold;
};

/** Interprets d100 threshold oracle rolls for actionable follow-ups & conditions. */
export const interpretThresholdOracle = (
  table: OracleKey,
  roll: number,
  assetIdx?: number
): IOracleFollowUp | undefined => {
  if (table === 'endureHarm') {
    if (roll <= 10) return { action: 'faceDeath' };
    if (roll <= 20) return { action: 'faceDeath', condition: 'dying' };
    if (roll <= 35) return { action: 'faceDeath', condition: 'unconscious' };
    if (roll <= 50) return { condition: 'reeling' };
  } else if (table === 'endureStress') {
    if (roll <= 10) return { action: 'faceDesolation' };
    if (roll <= 25) return { action: 'forsakeVow' };
  } else if (table === 'withstandDamage') {
    if (roll <= 25) return { action: 'overcomeDestruction', assetIdx };
    if (roll <= 40) return { action: 'brokenModule', assetIdx };
    if (roll <= 55) return { action: 'markCursed', assetIdx };
  }
  return undefined;
};

/** Outcome rules for chained threshold moves: Face Death, Face Desolation, Overcome Destruction. */
export const buildThresholdMoveOutcome = (
  moveId: ThresholdMoveId,
  outcome: Outcome,
  assetIdx?: number
): IOutcomeParts => {
  const p = emptyParts();
  if (moveId === 'faceDeath') {
    if (outcome === 'Strong Hit') {
      p.notes.push({ label: { key: 'combat.notes.deathRejected' }, tone: 'positive', icon: 'mdi-heart-pulse' });
    } else if (outcome === 'Weak Hit') {
      const g = group(
        'faceDeathWeak',
        1,
        [
          {
            id: 'deathBoundVow',
            label: { key: 'combat.choices.deathBoundVow' },
            icon: 'mdi-sword-cross',
            tone: 'warning',
            effects: [{ type: 'extremeVow', nameKey: 'combat.vows.deathBoundTitle' }],
          },
          {
            id: 'markDoomed',
            label: { key: 'combat.choices.markDoomed' },
            icon: 'mdi-skull-crossbones',
            tone: 'negative',
            effects: [{ type: 'impact', category: 'Burdens', name: 'Doomed', value: true }],
          },
        ],
        true,
        'threshold'
      );
      g.title = { key: 'combat.groups.thresholdOutcome' };
      p.choices.push(g);
    } else {
      p.autoEffects.push({ type: 'impact', category: 'Burdens', name: 'Doomed', value: true });
      p.notes.push({ label: { key: 'combat.notes.succumbedDeath' }, tone: 'negative', icon: 'mdi-skull' });
    }
    return p;
  }

  if (moveId === 'faceDesolation') {
    if (outcome === 'Strong Hit') {
      p.notes.push({ label: { key: 'combat.notes.desolationResisted' }, tone: 'positive', icon: 'mdi-brain' });
    } else if (outcome === 'Weak Hit') {
      const g = group(
        'faceDesolationWeak',
        1,
        [
          {
            id: 'markTormented',
            label: { key: 'combat.choices.markTormented' },
            icon: 'mdi-ghost',
            tone: 'negative',
            effects: [{ type: 'impact', category: 'Burdens', name: 'Tormented', value: true }],
          },
          {
            id: 'desolationVow',
            label: { key: 'combat.choices.desolationVow' },
            icon: 'mdi-sword-cross',
            tone: 'warning',
            effects: [{ type: 'extremeVow', nameKey: 'combat.vows.desolationTitle' }],
          },
        ],
        true,
        'threshold'
      );
      g.title = { key: 'combat.groups.thresholdOutcome' };
      p.choices.push(g);
    } else {
      p.autoEffects.push({ type: 'impact', category: 'Burdens', name: 'Tormented', value: true });
      p.notes.push({ label: { key: 'combat.notes.succumbedDesolation' }, tone: 'negative', icon: 'mdi-ghost' });
    }
    return p;
  }

  // Overcome Destruction
  if (outcome === 'Strong Hit') {
    p.notes.push({ label: { key: 'combat.notes.destructionAvoided' }, tone: 'positive', icon: 'mdi-rocket-launch' });
    p.choices.push(
      group('overcomeStrong', 1, [
        {
          id: 'recoverIntegrity',
          label: { key: 'combat.choices.rerouteSystems' },
          icon: 'mdi-wrench',
          tone: 'positive',
          effects: assetIdx !== undefined ? [{ type: 'assetTrack', assetIdx, delta: 1 }] : [],
          disabled: assetIdx === undefined,
        },
        { id: 'pressOn', label: { key: 'combat.choices.pressOn' }, icon: 'mdi-arrow-right', effects: [] },
      ])
    );
  } else {
    if (outcome === 'Miss' && assetIdx !== undefined) {
      p.autoEffects.push({ type: 'impact', category: 'Current Vehicle', name: 'Battered', value: true, assetIdx });
    }
    const g = group(
      'overcomeCost',
      1,
      [
        {
          id: 'destructionVow',
          label: { key: 'combat.choices.destructionVow' },
          icon: 'mdi-sword-cross',
          tone: 'warning',
          effects: [{ type: 'extremeVow', nameKey: 'combat.vows.destructionTitle' }],
        },
        {
          id: 'markIndebted',
          label: { key: 'combat.choices.markIndebted' },
          icon: 'mdi-cash-remove',
          tone: 'negative',
          effects: [{ type: 'impact', category: 'Burdens', name: 'Indebted', value: true }],
        },
        {
          id: 'markDoomed',
          label: { key: 'combat.choices.markDoomed' },
          icon: 'mdi-skull-crossbones',
          tone: 'negative',
          effects: [{ type: 'impact', category: 'Burdens', name: 'Doomed', value: true }],
        },
        {
          id: 'markTormented',
          label: { key: 'combat.choices.markTormented' },
          icon: 'mdi-ghost',
          tone: 'negative',
          effects: [{ type: 'impact', category: 'Burdens', name: 'Tormented', value: true }],
        },
      ],
      true,
      'threshold'
    );
    g.title = { key: 'combat.groups.thresholdOutcome' };
    p.choices.push(g);
  }
  return p;
};

/** Sacrifice Resources and Lose Momentum (no roll). */
export const buildNoRollSuffer = (moveId: SufferMoveId, ctx: ISufferCtx & ISufferCost): IOutcomeParts => {
  const p = emptyParts();
  if (moveId === 'sacrificeResources') {
    if (ctx.unprepared && ctx.before <= 0) {
      p.alerts.push({
        ...sufferAlert(ctx.severity, ['sacrificeResources']),
        message: { key: 'combat.alerts.alreadyUnprepared', params: { n: ctx.severity } },
      });
    } else if (ctx.after <= 0) {
      if (!ctx.unprepared) {
        p.autoEffects.push({ type: 'impact', category: 'Misfortunes', name: 'Unprepared', value: true });
        p.notes.push({ label: { key: 'combat.notes.becameUnprepared' }, tone: 'negative', icon: 'mdi-package-variant' });
      }
      if (ctx.overflow > 0) {
        p.alerts.push({
          ...sufferAlert(ctx.overflow as Severity, ['sacrificeResources']),
          message: { key: 'combat.alerts.supplyOverflow', params: { n: ctx.overflow } },
        });
      }
    }
  } else if (moveId === 'loseMomentum') {
    const exceeded = ctx.before - ctx.severity <= ctx.min;
    if (exceeded) {
      const g = group(
        'momentumFloor',
        1,
        [
          {
            id: 'eraseProgress',
            label: { key: 'combat.choices.eraseProgress' },
            icon: 'mdi-progress-close',
            tone: 'negative',
            effects: ctx.objectiveIdx >= 0 ? [{ type: 'progress', marks: -1, objectiveIdx: ctx.objectiveIdx }] : [],
            disabled: ctx.objectiveIdx < 0,
            disabledReason: { key: 'combat.notes.noObjective' },
          },
          {
            id: 'redirect',
            label: { key: 'combat.choices.redirectCost' },
            icon: 'mdi-call-split',
            tone: 'warning',
            effects: [],
            redirectSuffer: { severity: ctx.severity, exclude: ['loseMomentum'] },
          },
        ],
        true,
        'danger'
      );
      g.title = { key: 'combat.groups.momentumFloor' };
      p.choices.push(g);
    }
  }
  return p;
};

