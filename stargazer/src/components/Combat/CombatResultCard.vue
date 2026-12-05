<template>
  <div>
    <!-- Empty State -->
    <q-card
      v-if="!entry"
      flat
      class="asset-bg q-pa-sm q-mb-md row items-center q-gutter-sm"
      style="border: 1px dashed rgba(255, 255, 255, 0.16)"
    >
      <q-icon name="mdi-dice-6" color="primary" size="sm" />
      <div>
        <div class="text-subtitle2 text-weight-bold">{{ $t('combat.result.emptyTitle') }}</div>
        <div class="text-caption text-grey-4">{{ $t('combat.result.emptyHint') }}</div>
      </div>
    </q-card>

    <!-- Active Result Card (75% / 25%) -->
    <q-card v-else flat bordered class="result-card asset-bg overflow-hidden q-mb-md" :class="outcomeBorderClass">
      <div class="row items-stretch">
        <!-- Left 75% (or 100% if cannot burn) -->
        <div :class="burnPreview ? 'col-12 col-sm-9 q-pa-md' : 'col-12 q-pa-md'">
          <!-- Move Header -->
          <div class="row items-center justify-between no-wrap q-gutter-xs">
            <div class="row items-center q-gutter-xs">
              <span class="text-subtitle1 text-weight-bold">{{ $t(`combat.moveTitles.${entry.moveId}`) }}</span>
              <span v-if="entry.stat" class="text-caption text-grey-4">({{ $t(`stats.${entry.stat}`) }})</span>
              <span v-if="entry.targetName" class="text-caption text-grey-4">· {{ entry.targetName }}</span>
              <q-badge v-if="entry.severity" color="negative" text-color="white">-{{ entry.severity }}</q-badge>
              <q-chip
                v-if="entry.burnt"
                dense
                color="warning"
                text-color="dark"
                icon="mdi-fire"
                class="q-ma-none text-weight-bold"
              >
                {{ $t('combat.result.burntBadge') }}
              </q-chip>
            </div>
            <q-btn icon="close" flat dense round size="sm" @click="$emit('dismiss')">
              <q-tooltip>{{ $t('combat.result.dismiss') }}</q-tooltip>
            </q-btn>
          </div>

          <!-- Dice Scoreboard -->
          <template v-if="entry.roll && entry.outcome">
            <div class="row items-center q-gutter-sm q-mt-xs">
              <span :class="outcomeTextClass" class="text-h6 text-weight-bold">
                {{ $t(`roll.outcomes.${entry.outcome}`) }}
              </span>
              <q-chip
                v-if="entry.roll.challenge.match"
                dense
                color="accent"
                text-color="dark"
                icon="mdi-flash"
                class="text-weight-bold q-ma-none"
              >
                {{ $t('roll.outcomes.withMatch') }}
              </q-chip>
              <span class="text-grey-5">|</span>
              <span class="die-pill die-pill--action" :class="outcomeTextClass">
                {{ entry.roll.action.score }}
              </span>
              <span class="text-caption text-grey-4">{{ $t('roll.outcomes.vs') }}</span>
              <span class="die-pill" :class="entry.roll.challenge.die1.color">
                {{ entry.roll.challenge.die1.roll }}
              </span>
              <span class="die-pill" :class="entry.roll.challenge.die2.color">
                {{ entry.roll.challenge.die2.roll }}
              </span>
            </div>

            <div class="text-caption text-grey-4 q-mt-xs">
              <template v-if="entry.progressRoll">
                {{ $t('combat.result.progressScore', { score: entry.roll.action.score }) }}
              </template>
              <template v-else>
                {{
                  $t('combat.result.actionBreakdown', {
                    die: entry.roll.action.die,
                    base: baseLabel,
                    baseVal: entry.baseValue ?? 0,
                    adds: entry.adds ?? 0,
                  })
                }}
              </template>
            </div>

            <q-chip
              v-if="entry.downgradedFrom"
              dense
              outline
              color="warning"
              icon="mdi-alert"
              class="q-mt-xs q-ma-none"
            >
              {{ $t('combat.result.downgraded', { from: $t(`roll.outcomes.${entry.downgradedFrom}`) }) }}
            </q-chip>
          </template>

          <div v-else class="text-caption text-grey-4 q-mt-xs">
            {{ entry.acceptedWithoutRoll ? $t('combat.result.acceptedNoRoll') : $t('combat.result.noRollMove') }}
          </div>

          <!-- Cost Paid Chips -->
          <div v-if="entry.costEffects.length > 0" class="row items-center q-gutter-xs q-mt-sm">
            <span class="text-caption text-grey-4">{{ $t('combat.result.costPaid') }}:</span>
            <q-chip
              v-for="(chip, idx) in costChips"
              :key="`cost-${idx}`"
              dense
              outline
              :color="chip.color"
              :icon="chip.icon"
              class="q-ma-none"
            >
              {{ chip.label }}
              <span v-if="entry.costEffects[idx]?.type === 'momentum' && (entry.costEffects[idx] as { overflow?: boolean }).overflow" class="q-ml-xs text-caption">
                ({{ $t('combat.result.overflowSuffix') }})
              </span>
            </q-chip>
          </div>

          <!-- Auto Effects Chips -->
          <div v-if="entry.autoEffects.length > 0" class="row items-center q-gutter-xs q-mt-xs">
            <span class="text-caption text-grey-4">{{ $t('combat.result.effectsApplied') }}:</span>
            <q-chip
              v-for="(chip, idx) in autoChips"
              :key="`auto-${idx}`"
              dense
              outline
              :color="chip.color"
              :icon="chip.icon"
              class="q-ma-none"
            >
              {{ chip.label }}
            </q-chip>
          </div>

          <!-- Notes -->
          <div v-if="entry.notes.length > 0" class="row items-center q-gutter-xs q-mt-xs">
            <q-chip
              v-for="(note, idx) in entry.notes"
              :key="`note-${idx}`"
              dense
              outline
              :color="toneToColor(note.tone)"
              :icon="note.icon || 'mdi-information-outline'"
              class="q-ma-none"
            >
              {{ $t(note.label.key, note.label.params || {}) }}
            </q-chip>
          </div>

          <!-- Interactive Choices -->
          <div
            v-for="group in entry.choices"
            :key="group.id"
            class="q-pa-sm rounded-borders q-mt-sm"
            :class="`choice-box--${group.variant || 'default'}`"
          >
            <div class="row items-center justify-between q-mb-xs">
              <div class="row items-center q-gutter-xs text-caption text-weight-bold">
                <q-icon v-if="group.variant === 'threshold'" name="mdi-skull-crossbones" color="negative" size="xs" />
                <span>{{ $t(group.title.key, group.title.params || {}) }}</span>
              </div>
              <span v-if="group.picks > 1" class="text-caption text-grey-4">
                {{ $t('combat.result.pickedCount', { picked: group.selected.length, total: group.picks }) }}
              </span>
            </div>

            <div v-if="group.hint" class="text-caption text-grey-4 q-mb-xs">
              {{ $t(group.hint.key, group.hint.params || {}) }}
            </div>

            <div class="row q-gutter-xs">
              <q-btn
                v-for="opt in group.options"
                :key="opt.id"
                size="sm"
                no-caps
                :unelevated="group.selected.includes(opt.id)"
                :outline="!group.selected.includes(opt.id)"
                :color="toneToColor(opt.tone)"
                :icon="group.selected.includes(opt.id) ? 'mdi-check-circle' : opt.icon"
                :disable="
                  Boolean(
                    opt.disabled ||
                      group.selected.includes(opt.id) ||
                      (!group.selected.includes(opt.id) && group.selected.length >= group.picks)
                  )
                "
                :class="{ 'opacity-45': !group.selected.includes(opt.id) && group.selected.length >= group.picks }"
                :label="$t(opt.label.key, opt.label.params || {})"
                @click="$emit('select-choice', group.id, opt.id)"
              >
                <q-tooltip v-if="opt.disabled && opt.disabledReason">
                  {{ $t(opt.disabledReason.key, opt.disabledReason.params || {}) }}
                </q-tooltip>
              </q-btn>
            </div>

            <!-- Group d100 Table Result -->
            <div v-if="group.oracleResult" class="q-mt-sm q-pa-xs rounded-borders oracle-result-box">
              <div class="row items-center q-gutter-xs">
                <q-badge color="warning" text-color="dark" class="text-weight-bold">
                  d100: {{ group.oracleResult.roll }}
                </q-badge>
                <span class="text-body2">{{ group.oracleResult.text }}</span>
                <q-chip
                  v-if="group.oracleResult.followUp?.condition"
                  dense
                  color="negative"
                  text-color="white"
                  icon="mdi-alert-circle"
                  class="q-ma-none text-caption"
                >
                  {{ $t(`combat.conditions.${group.oracleResult.followUp.condition}`) }}
                </q-chip>
              </div>
              <div v-if="criticalWarningKey(group.oracleResult)" class="text-caption text-negative text-weight-bold q-mt-xs">
                <q-icon name="mdi-skull-crossbones" class="q-mr-xs" />
                {{ $t(criticalWarningKey(group.oracleResult) || '') }}
              </div>
              <div v-if="group.oracleResult.followUp?.action" class="row q-gutter-xs q-mt-xs">
                <q-btn
                  v-if="group.oracleResult.followUp.action === 'faceDeath'"
                  size="sm"
                  unelevated
                  no-caps
                  color="negative"
                  icon="mdi-skull"
                  :label="$t('combat.result.actions.faceDeath')"
                  :disable="group.oracleResult.followUp.done"
                  @click="$emit('trigger-threshold', 'faceDeath', undefined, group.id)"
                />
                <q-btn
                  v-else-if="group.oracleResult.followUp.action === 'faceDesolation'"
                  size="sm"
                  unelevated
                  no-caps
                  color="negative"
                  icon="mdi-ghost"
                  :label="$t('combat.result.actions.faceDesolation')"
                  :disable="group.oracleResult.followUp.done"
                  @click="$emit('trigger-threshold', 'faceDesolation', undefined, group.id)"
                />
                <q-btn
                  v-else-if="group.oracleResult.followUp.action === 'overcomeDestruction'"
                  size="sm"
                  unelevated
                  no-caps
                  color="negative"
                  icon="mdi-rocket-launch"
                  :label="$t('combat.result.actions.overcomeDestruction')"
                  :disable="group.oracleResult.followUp.done"
                  @click="$emit('trigger-threshold', 'overcomeDestruction', group.oracleResult.followUp.assetIdx, group.id)"
                />
                <q-btn
                  v-else-if="group.oracleResult.followUp.action === 'forsakeVow'"
                  size="sm"
                  unelevated
                  no-caps
                  color="warning"
                  text-color="dark"
                  icon="mdi-open-in-new"
                  :label="$t('combat.result.actions.forsakeVow')"
                  to="/challenges"
                />
                <q-btn
                  v-else-if="group.oracleResult.followUp.action === 'brokenModule'"
                  size="sm"
                  unelevated
                  no-caps
                  color="warning"
                  text-color="dark"
                  icon="mdi-tools"
                  :label="$t('combat.result.actions.brokenModule')"
                  to="/assets"
                />
                <q-btn
                  v-else-if="group.oracleResult.followUp.action === 'markCursed'"
                  size="sm"
                  unelevated
                  no-caps
                  color="negative"
                  icon="mdi-alert-octagram"
                  :label="$t('combat.result.actions.markCursed')"
                  :disable="group.oracleResult.followUp.done"
                  @click="$emit('mark-cursed', group.oracleResult.followUp.assetIdx, group.id)"
                />
              </div>
            </div>
          </div>

          <!-- Alerts -->
          <div
            v-for="alert in entry.alerts"
            :key="alert.id"
            class="q-pa-sm rounded-borders q-mt-sm sf-alert-banner"
            :class="[
              `sf-alert-banner--${alert.type}`,
              { 'sf-pulse-border': alert.type === 'suffer' && !alert.resolved },
            ]"
          >
            <div class="row items-center justify-between q-gutter-xs">
              <div class="row items-center q-gutter-xs col">
                <q-icon
                  :name="alert.type === 'suffer' || alert.type === 'payPrice' ? 'mdi-alert' : 'mdi-information-outline'"
                  :color="alert.type === 'oracle' ? 'warning' : 'negative'"
                  size="xs"
                />
                <span class="text-body2 text-weight-bold">{{ $t(alert.message.key, alert.message.params || {}) }}</span>
              </div>

              <div class="col-auto row items-center q-gutter-xs">
                <q-btn
                  v-if="alert.type === 'suffer' && !alert.resolved"
                  flat
                  dense
                  size="sm"
                  color="white"
                  icon="mdi-chevron-down"
                  :label="$t('combat.result.goToSuffer')"
                  @click="$emit('focus-suffer')"
                />
                <q-chip v-else-if="alert.type === 'suffer' && alert.resolved" dense color="positive" text-color="dark" icon="mdi-check" class="q-ma-none">
                  {{ $t('combat.result.resolvedTag') }}
                </q-chip>

                <q-btn
                  v-if="alert.oracle && !alert.oracleResult && !alert.structureTwist"
                  unelevated
                  dense
                  size="sm"
                  :color="alert.type === 'oracle' ? 'warning' : 'negative'"
                  :text-color="alert.type === 'oracle' ? 'dark' : 'white'"
                  icon="mdi-dice-multiple"
                  :label="$t(alert.oracle === 'payThePrice' ? 'combat.result.rollPayThePrice' : 'combat.result.rollDecisiveTable')"
                  @click="$emit('roll-oracle', alert.id)"
                />
                <q-btn
                  v-if="alert.oracle === 'payThePrice' && !alert.oracleResult && !alert.structureTwist"
                  outline
                  dense
                  no-caps
                  size="sm"
                  color="warning"
                  icon="mdi-flash"
                  :label="$t('combat.result.generateTwist')"
                  @click="$emit('roll-twist', alert.id)"
                />
              </div>
            </div>

            <div v-if="alert.oracleResult" class="q-mt-xs q-pa-xs rounded-borders oracle-result-box row items-center justify-between no-wrap">
              <div class="row items-center q-gutter-xs col">
                <q-badge :color="alert.type === 'oracle' ? 'warning' : 'negative'" :text-color="alert.type === 'oracle' ? 'dark' : 'white'" class="text-weight-bold">
                  d100: {{ alert.oracleResult.roll }}
                </q-badge>
                <span class="text-body2">{{ alert.oracleResult.text }}</span>
                <q-btn
                  v-if="alert.oracleResult.table === 'payThePrice' && alert.oracleResult.roll >= 42 && alert.oracleResult.roll <= 44"
                  outline
                  dense
                  no-caps
                  size="xs"
                  color="light-green-5"
                  icon="mdi-radioactive"
                  :label="$t('combat.result.triggerContamination')"
                  @click="$emit('trigger-contamination')"
                />
              </div>
              <q-btn flat dense round size="xs" icon="mdi-refresh" @click="$emit('roll-oracle', alert.id)">
                <q-tooltip>{{ $t('combat.result.rerollOracle') }}</q-tooltip>
              </q-btn>
            </div>

            <div v-if="alert.structureTwist" class="q-mt-xs q-pa-xs rounded-borders oracle-result-box q-gutter-y-xs">
              <div class="row items-center justify-between">
                <q-badge color="warning" text-color="dark" class="text-weight-bold">⚡ Reviravolta Jogável</q-badge>
                <q-btn flat dense round size="xs" icon="mdi-refresh" @click="$emit('roll-twist', alert.id)">
                  <q-tooltip>{{ $t('combat.result.rerollOracle') }}</q-tooltip>
                </q-btn>
              </div>
              <div class="text-body2">{{ alert.structureTwist.narrative }}</div>
              <div v-if="alert.structureTwist.weirdness" class="text-caption text-light-green-4">
                {{ alert.structureTwist.weirdness }}
              </div>
            </div>
          </div>
        </div>

        <!-- Right 25%: Burn Momentum -->
        <div v-if="burnPreview" class="col-12 col-sm-3 q-pa-md column items-center justify-center text-center burn-pane">
          <q-btn
            color="warning"
            text-color="dark"
            icon="mdi-fire"
            :label="$t('character.burnMomentum')"
            unelevated
            class="full-width text-weight-bold q-mb-xs"
            @click="$emit('burn')"
          />
          <q-chip v-if="entry.outcome" dense outline color="warning" class="q-ma-none q-mb-xs text-weight-bold">
            {{
              $t('combat.result.burnUpgrade', {
                from: $t(`roll.outcomes.${entry.outcome}`),
                to: $t(`roll.outcomes.${burnPreview}`),
              })
            }}
          </q-chip>
          <div class="text-caption text-grey-3">
            {{ $t('combat.result.burnCostHint', { current: currentMomentum, reset: momentumReset }) }}
          </div>
          <div class="text-caption text-grey-4 q-mt-xs" style="font-size: 0.72rem; line-height: 1.2">
            {{ $t('combat.burnMomentumHelper') }}
          </div>
        </div>
      </div>
    </q-card>

    <!-- Collapsible History -->
    <q-expansion-item
      v-if="history.length > 0"
      dense
      header-class="text-caption text-grey-4 q-px-sm"
      icon="mdi-history"
      :label="$t('combat.result.historyTitle', { count: history.length })"
      class="asset-bg rounded-borders q-mb-md"
    >
      <div class="q-px-sm q-pb-sm column q-gutter-xs">
        <div v-for="h in history" :key="h.id" class="row items-center justify-between text-caption">
          <span>
            <b>{{ $t(`combat.moveTitles.${h.moveId}`) }}</b>
            <span v-if="h.stat" class="text-grey-4"> ({{ $t(`stats.${h.stat}`) }})</span>
            <span v-if="h.severity" class="text-negative"> -{{ h.severity }}</span>
          </span>
          <span v-if="h.roll && h.outcome" :class="h.outcome === 'Strong Hit' ? 'text-positive' : h.outcome === 'Weak Hit' ? 'text-warning' : 'text-negative'">
            {{ $t(`roll.outcomes.${h.outcome}`) }} ({{ h.roll.action.score }} vs {{ h.roll.challenge.die1.roll }} | {{ h.roll.challenge.die2.roll }})
          </span>
        </div>
      </div>
    </q-expansion-item>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, PropType } from 'vue';
import { useI18n } from 'vue-i18n';
import { ISGAsset } from 'src/components/models';
import { ICombatLogEntry, IOracleResult, Outcome, ThresholdMoveId, Tone } from './types';
import { formatEffectChip } from './useCombatUi';

export default defineComponent({
  name: 'CombatResultCard',
  props: {
    entry: { type: Object as PropType<ICombatLogEntry | null>, default: null },
    history: { type: Array as PropType<ICombatLogEntry[]>, default: () => [] },
    burnPreview: { type: String as PropType<Outcome | null>, default: null },
    currentMomentum: { type: Number, required: true },
    momentumReset: { type: Number, required: true },
    assets: { type: Array as PropType<ISGAsset[]>, default: () => [] },
  },
  emits: {
    dismiss: () => true,
    burn: () => true,
    'select-choice': (groupId: string, optionId: string) => Boolean(groupId && optionId),
    'roll-oracle': (alertId: string) => Boolean(alertId),
    'roll-twist': (alertId: string) => Boolean(alertId),
    'trigger-contamination': () => true,
    'focus-suffer': () => true,
    'trigger-threshold': (moveId: ThresholdMoveId, assetIdx?: number, groupId?: string) =>
      Boolean(moveId && (assetIdx === undefined || typeof assetIdx === 'number') && (groupId === undefined || typeof groupId === 'string')),
    'mark-cursed': (assetIdx?: number, groupId?: string) =>
      (assetIdx === undefined || typeof assetIdx === 'number') && (groupId === undefined || typeof groupId === 'string'),
  },
  setup(props) {
    const { t } = useI18n();

    const outcomeBorderClass = computed(() => {
      const o = props.entry?.outcome;
      if (o === 'Strong Hit') return 'result-card--strong';
      if (o === 'Weak Hit') return 'result-card--weak';
      return 'result-card--miss';
    });

    const outcomeTextClass = computed(() => {
      const o = props.entry?.outcome;
      if (o === 'Strong Hit') return 'text-positive';
      if (o === 'Weak Hit') return 'text-warning';
      return 'text-negative';
    });

    const baseLabel = computed(() => {
      const e = props.entry;
      if (!e) return '';
      if (e.base) return t(e.base.key, e.base.params || {});
      if (e.stat) return t(`stats.${e.stat}`);
      return '';
    });

    const costChips = computed(() => (props.entry?.costEffects || []).map((fx) => formatEffectChip(fx, t, props.assets)));
    const autoChips = computed(() => (props.entry?.autoEffects || []).map((fx) => formatEffectChip(fx, t, props.assets)));

    const toneToColor = (tone?: Tone): string => {
      if (tone === 'positive') return 'positive';
      if (tone === 'negative') return 'negative';
      if (tone === 'warning') return 'warning';
      if (tone === 'info') return 'info';
      return 'primary';
    };

    const criticalWarningKey = (res: IOracleResult): string | null => {
      if (res.table === 'endureHarm' && res.roll <= 10) return 'combat.result.faceDeathWarning';
      if (res.table === 'endureStress' && res.roll <= 10) return 'combat.result.faceDesolationWarning';
      if (res.table === 'withstandDamage' && res.roll <= 25) return 'combat.result.destructionWarning';
      return null;
    };

    return {
      outcomeBorderClass,
      outcomeTextClass,
      baseLabel,
      costChips,
      autoChips,
      toneToColor,
      criticalWarningKey,
    };
  },
});
</script>

<style lang="scss" scoped>
.result-card {
  &--strong {
    border-left: 4px solid $positive;
  }
  &--weak {
    border-left: 4px solid $warning;
  }
  &--miss {
    border-left: 4px solid $negative;
  }
}

.die-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 28px;
  height: 26px;
  padding: 0 7px;
  border-radius: 6px;
  font-weight: 700;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.16);

  &--action {
    border-width: 2px;
  }
}

.choice-box {
  &--default {
    background: rgba(255, 255, 255, 0.04);
  }
  &--danger {
    background: rgba(191, 97, 106, 0.1);
    border-left: 3px solid $negative;
  }
  &--threshold {
    background: rgba(191, 97, 106, 0.14);
    border: 1px solid rgba(191, 97, 106, 0.7);
  }
}

.sf-alert-banner {
  background: rgba(191, 97, 106, 0.16);
  border: 1px solid rgba(191, 97, 106, 0.65);

  &--oracle {
    background: rgba(235, 203, 139, 0.14);
    border-color: rgba(235, 203, 139, 0.65);
  }
}

@keyframes sf-pulse-border {
  0%,
  100% {
    box-shadow: 0 0 0 0 rgba(191, 97, 106, 0.65);
  }
  50% {
    box-shadow: 0 0 0 5px rgba(191, 97, 106, 0);
  }
}

.sf-pulse-border {
  animation: sf-pulse-border 1.4s ease-in-out infinite;
}

.oracle-result-box {
  background: rgba(0, 0, 0, 0.22);
}

.opacity-45 {
  opacity: 0.45;
}

.burn-pane {
  border-top: 1px solid rgba(255, 255, 255, 0.18);
  @media (min-width: 600px) {
    border-top: none;
    border-left: 1px solid rgba(255, 255, 255, 0.18);
  }
}
</style>

