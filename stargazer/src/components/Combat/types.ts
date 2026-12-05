/**
 * Combat tab — UI contract.
 *
 * The UI layer (components in this folder) only *describes* what should happen through
 * declarative `CombatEffect`s, choices and alerts. Executing those effects against the
 * character sheet (and reverting them when momentum is burnt) is the job of the engine
 * in `./engine.ts` (backend).
 */
import { IRollData, IStats } from 'src/components/models';

export type StatKey = keyof IStats;
export type Outcome = 'Strong Hit' | 'Weak Hit' | 'Miss';
export type Severity = 1 | 2 | 3;
export type Tone = 'positive' | 'negative' | 'warning' | 'info' | 'neutral';

export type CombatMoveId = 'enterTheFray' | 'strike' | 'gainGround' | 'clash' | 'reactUnderFire' | 'battle';
export type SufferMoveId =
  | 'endureHarm'
  | 'endureStress'
  | 'endureContamination'
  | 'sacrificeResources'
  | 'loseMomentum'
  | 'withstandDamage'
  | 'companionHit';
export type ObjectiveMoveId = 'takeDecisiveAction' | 'faceDefeat';
export type ThresholdMoveId = 'faceDeath' | 'faceDesolation' | 'overcomeDestruction';
export type AnyMoveId = CombatMoveId | SufferMoveId | ObjectiveMoveId | ThresholdMoveId;

export type MeterKey = 'health' | 'spirit' | 'supply';

/** Oracle tables that can be rolled from the result card. */
export type OracleKey = 'payThePrice' | 'takeDecisiveAction' | 'endureHarm' | 'endureStress' | 'withstandDamage';

export const ORACLE_IDS: Record<OracleKey, string> = {
  payThePrice: 'Starforged/Oracles/Moves/Pay_the_Price',
  takeDecisiveAction: 'Starforged/Oracles/Moves/Take_Decisive_Action',
  endureHarm: 'Starforged/Oracles/Moves/Endure_Harm',
  endureStress: 'Starforged/Oracles/Moves/Endure_Stress',
  withstandDamage: 'Starforged/Oracles/Moves/Withstand_Damage',
};

/** A single, atomic change to the character sheet / combat state. */
export type CombatEffect =
  | { type: 'momentum'; delta: number; overflow?: boolean }
  | { type: 'momentumReset' }
  | { type: 'control'; value: boolean }
  /** `marks` may be negative (erase progress). `objectiveIdx` = index in `combat.objectives`. */
  | { type: 'progress'; marks: number; objectiveIdx: number }
  | { type: 'meter'; meter: MeterKey; delta: number }
  /** `assetIdx` = index in `character.assets`. */
  | { type: 'assetTrack'; assetIdx: number; delta: number }
  /**
   * Mark/unmark an impact. `category`/`name` follow `character.impacts` keys
   * (e.g. 'Misfortunes' / 'Wounded'). For vehicles `assetIdx` is also given so the
   * asset `battered` / `cursed` flag can be kept in sync.
   */
  | { type: 'impact'; category: string; name: string; value: boolean; assetIdx?: number }
  | { type: 'nextMoveBonus'; value: number }
  | { type: 'objective'; objectiveIdx: number; status: 'achieved' | 'lost' }
  | { type: 'extremeVow'; nameKey: string };

/** i18n key + params, translated by the components. */
export interface ILabel {
  key: string;
  params?: Record<string, string | number>;
}

export interface IChoiceOption {
  id: string;
  label: ILabel;
  icon?: string;
  tone?: Tone;
  effects: CombatEffect[];
  /** Rolls an oracle table instead of (or in addition to) applying effects. */
  oracle?: OracleKey;
  /** Asks the player to apply the cost to another suffer move (highlights suffer cards). */
  redirectSuffer?: { severity: Severity; exclude: SufferMoveId[] };
  disabled?: boolean;
  disabledReason?: ILabel;
}

export type OracleFollowUpAction =
  | 'faceDeath'
  | 'faceDesolation'
  | 'overcomeDestruction'
  | 'markCursed'
  | 'forsakeVow'
  | 'brokenModule';

export interface IOracleFollowUp {
  action?: OracleFollowUpAction;
  condition?: 'dying' | 'unconscious' | 'reeling';
  assetIdx?: number;
  done?: boolean;
}

export interface IOracleResult {
  table: OracleKey;
  roll: number;
  text: string;
  followUp?: IOracleFollowUp;
}

export interface IChoiceGroup {
  id: string;
  title: ILabel;
  hint?: ILabel;
  /** How many distinct options must be picked. */
  picks: number;
  /** Required groups block the "resolved" state of the card until picked. */
  required: boolean;
  variant?: 'default' | 'danger' | 'threshold';
  options: IChoiceOption[];
  /** UI state: ids of the options already chosen (and applied). */
  selected: string[];
  oracleResult?: IOracleResult;
}

export interface ICombatAlert {
  id: string;
  type: 'suffer' | 'payPrice' | 'oracle' | 'warning' | 'info';
  message: ILabel;
  /** For `suffer` alerts: the severity that should pulse on the suffer cards. */
  severity?: Severity;
  /** Suffer moves that should NOT be highlighted (e.g. supply already depleted). */
  exclude?: SufferMoveId[];
  /** Optional table that can be rolled from the alert (Pay the Price, Take Decisive Action…). */
  oracle?: OracleKey;
  oracleResult?: IOracleResult;
  structureTwist?: {
    narrative: string;
    weirdness?: string;
  };
  resolved: boolean;
  resolvedBy?: ILabel;
}

export interface INote {
  label: ILabel;
  tone: Tone;
  icon?: string;
}

export interface ICombatLogEntry {
  id: string;
  kind: 'combat' | 'suffer' | 'objective' | 'threshold';
  moveId: AnyMoveId;
  createdAt: number;

  /** Rolled stat (action rolls). */
  stat?: StatKey;
  /** Label for non-stat bases (e.g. "Health 3", "Integrity 2", "Progress 6"). */
  base?: ILabel;
  baseValue?: number;
  /** Suffer moves: meter value immediately after applying severity cost (before Miss/burn changes). */
  meterAfterCost?: number;
  /** Suffer moves: true when player accepted damage/cost without rolling (meter > 0). */
  acceptedWithoutRoll?: boolean;
  adds?: number;
  /** Severity chosen on a suffer move. */
  severity?: Severity;
  /** Name of the objective / vehicle / companion targeted. */
  targetName?: string;
  objectiveIdx?: number;
  assetIdx?: number;

  /** Undefined for moves without a roll (Sacrifice Resources, Lose Momentum, Face Defeat). */
  roll?: IRollData;
  /** Final outcome after rule adjustments (e.g. Take Decisive Action downgrade in a bad spot). */
  outcome?: Outcome;
  downgradedFrom?: Outcome;
  progressRoll?: boolean;
  burnt: boolean;
  /** Score before momentum was burnt. */
  originalScore?: number;
  originalOutcome?: Outcome;

  /** Suffer moves: cost applied BEFORE the roll (never reverted by burning momentum). */
  costEffects: CombatEffect[];
  /** Effects applied automatically by the outcome (reverted when momentum is burnt). */
  autoEffects: CombatEffect[];
  choices: IChoiceGroup[];
  alerts: ICombatAlert[];
  notes: INote[];
}

export interface ISufferTarget {
  assetIdx: number;
  name: string;
  value: number;
  max: number;
  battered?: boolean;
  cursed?: boolean;
}

