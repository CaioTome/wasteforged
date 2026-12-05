<template>
  <div class="q-mt-md">
    <!-- Header (clickable toggle when collapsible) -->
    <div
      class="row items-center justify-between q-gutter-xs q-mb-xs q-pa-xs rounded-borders"
      :class="[
        { 'cursor-pointer suffer-collapse-header': collapsible },
        { 'suffer-collapse-header--alert': activeSufferAlert && !activeSufferAlert.resolved },
      ]"
      @click="collapsible ? (expanded = !expanded) : undefined"
    >
      <div class="row items-center q-gutter-xs">
        <q-icon name="mdi-alert" color="negative" size="sm" />
        <div class="text-subtitle1 text-weight-bold sf-header text-negative">{{ $t('combat.suffer.title') }}</div>
        <q-badge v-if="activeSufferAlert && !activeSufferAlert.resolved" color="negative" text-color="white">
          -{{ activeSufferAlert.severity ?? 1 }}
        </q-badge>
      </div>
      <div v-if="collapsible" class="row items-center q-gutter-xs">
        <span class="text-caption text-grey-4">{{ expanded ? $t('common.hide') : $t('common.show') }}</span>
        <q-icon :name="expanded ? 'expand_less' : 'expand_more'" color="grey-4" />
      </div>
    </div>

    <q-slide-transition>
      <div v-show="!collapsible || expanded">
        <div
          v-if="activeSufferAlert && !activeSufferAlert.resolved"
          class="suffer-hint-banner q-pa-xs q-px-sm rounded-borders q-mb-sm text-caption text-weight-bold"
        >
          <q-icon name="mdi-alert-outline" class="q-mr-xs" />
          {{ $t('combat.suffer.activeAlertHint', { n: activeSufferAlert.severity ?? 1 }) }}
        </div>

        <!-- Resist vs Accept Cost Mode Toggle -->
        <div class="row items-center justify-between q-mb-sm q-gutter-xs">
          <span class="text-caption text-grey-4">{{ $t('combat.suffer.resistModeLabel') }}</span>
          <q-btn-toggle
            v-model="rollToResist"
            dense
            no-caps
            unelevated
            size="sm"
            toggle-color="primary"
            toggle-text-color="dark"
            color="grey-9"
            text-color="grey-3"
            :options="[
              { label: $t('combat.suffer.modeResist'), value: true },
              { label: $t('combat.suffer.modeAccept'), value: false },
            ]"
          />
        </div>

        <div class="column q-gutter-sm">
          <q-card
            v-for="move in visibleMoves"
            :key="move.id"
            flat
            bordered
            class="asset-bg q-pa-sm suffer-card"
            :class="{
              'suffer-card--alert': isCardEligible(move.id) || highlightMove === move.id,
            }"
          >
            <!-- Header row -->
            <div class="row items-center justify-between no-wrap q-gutter-xs">
              <div class="row items-center q-gutter-xs col">
                <q-icon :name="move.icon" color="negative" size="xs" />
                <span class="text-subtitle2 text-weight-bold">{{ $t(`combat.suffer.moves.${move.id}.name`) }}</span>

                <q-chip
                  v-for="badge in moveImpactBadges(move.id)"
                  :key="badge"
                  dense
                  color="negative"
                  text-color="white"
                  class="q-ma-none text-caption"
                >
                  {{ badge }}
                </q-chip>

                <q-chip
                  v-if="move.rolls && currentMeterValue(move.id) <= 0"
                  dense
                  outline
                  color="warning"
                  icon="mdi-dice-6"
                  class="q-ma-none text-caption"
                >
                  {{ $t('combat.suffer.rollRequired') }}
                </q-chip>
              </div>

              <div class="row items-center q-gutter-xs col-auto">
                <q-select
                  v-if="move.target === 'vehicle' && vehicles.length > 1"
                  :model-value="selectedVehicleIdx"
                  @update:model-value="(v) => $emit('update:selectedVehicleIdx', Number(v) || 0)"
                  :options="vehicleOpts"
                  map-options
                  emit-value
                  dense
                  outlined
                  style="min-width: 120px"
                  :label="$t('combat.suffer.selectVehicle')"
                />
                <q-select
                  v-if="move.target === 'companion' && companions.length > 1"
                  :model-value="selectedCompanionIdx"
                  @update:model-value="(v) => $emit('update:selectedCompanionIdx', Number(v) || 0)"
                  :options="companionOpts"
                  map-options
                  emit-value
                  dense
                  outlined
                  style="min-width: 120px"
                  :label="$t('combat.suffer.selectCompanion')"
                />

                <q-badge :color="move.id === 'endureContamination' ? 'light-green-7' : 'negative'" text-color="white" class="text-weight-bold q-pa-xs">
                  {{ meterBadge(move.id) }}
                </q-badge>
              </div>
            </div>

            <!-- Formula / Description -->
            <div class="text-caption text-grey-4 q-mb-xs">
              {{ $t(`combat.suffer.moves.${move.id}.desc`) }} · {{ formulaText(move) }}
            </div>

            <!-- Contamination Rank Controls -->
            <template v-if="move.id === 'endureContamination'">
              <div class="row items-center justify-between q-gutter-xs q-mb-xs">
                <q-btn-toggle
                  dense
                  unelevated
                  no-caps
                  size="xs"
                  toggle-color="positive"
                  v-model="contaminationProtected"
                  :options="[
                    { label: 'Exposto', value: 0 },
                    { label: 'Protegido (-2)', value: 2 },
                    { label: 'Blindado (-3)', value: 3 },
                  ]"
                />
              </div>
              <div class="row q-gutter-xs">
                <q-btn
                  v-for="r in contaminationRanks"
                  :key="`cr-${r.rank}`"
                  size="xs"
                  color="light-green-7"
                  outline
                  no-caps
                  class="col"
                  :label="r.label"
                  @click="$emit('suffer-contamination', r.rank, contaminationProtected)"
                />
              </div>
            </template>

            <!-- Severity Buttons -->
            <div v-else class="row q-gutter-xs">
              <q-btn
                v-for="sev in severities"
                :key="sev"
                size="sm"
                color="negative"
                no-caps
                :unelevated="isHighlighted(move.id, sev)"
                :outline="!isHighlighted(move.id, sev)"
                :class="['col', { 'sf-severity-pulse': isHighlighted(move.id, sev) }]"
                :label="severityLabel(move, sev)"
                @click="onSufferClick(move.id, sev)"
              />
            </div>
          </q-card>
        </div>
      </div>
    </q-slide-transition>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, PropType, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { IStats, ITracks } from 'src/components/models';
import { useCampaign } from 'src/store/campaign';
import { getContaminationTotalTicks } from 'src/lib/wasteforgedHelpers';
import { ISufferMoveDef, SEVERITIES, SUFFER_MOVES } from './rules';
import { ICombatAlert, ISufferTarget, Severity, SufferMoveId } from './types';

interface IActiveImpacts {
  wounded: boolean;
  permanentlyHarmed: boolean;
  shaken: boolean;
  traumatized: boolean;
  unprepared: boolean;
  battered: boolean;
  cursed: boolean;
}

export default defineComponent({
  name: 'SufferMovesSection',
  props: {
    tracks: { type: Object as PropType<ITracks>, required: true },
    stats: { type: Object as PropType<IStats>, required: true },
    activeImpacts: { type: Object as PropType<IActiveImpacts>, required: true },
    vehicles: { type: Array as PropType<ISufferTarget[]>, default: () => [] },
    companions: { type: Array as PropType<ISufferTarget[]>, default: () => [] },
    selectedVehicleIdx: { type: Number, default: 0 },
    selectedCompanionIdx: { type: Number, default: 0 },
    activeSufferAlert: { type: Object as PropType<ICombatAlert | null>, default: null },
    collapsible: { type: Boolean, default: true },
    highlightMove: { type: String as PropType<SufferMoveId | undefined>, default: undefined },
  },
  emits: {
    suffer: (moveId: SufferMoveId, severity: Severity, assetIdx?: number, rollToResist?: boolean) =>
      Boolean(
        moveId &&
          severity &&
          (assetIdx === undefined || typeof assetIdx === 'number') &&
          (rollToResist === undefined || typeof rollToResist === 'boolean')
      ),
    'update:selectedVehicleIdx': (idx: number) => typeof idx === 'number',
    'update:selectedCompanionIdx': (idx: number) => typeof idx === 'number',
    'suffer-contamination': (rank: 1 | 2 | 3 | 4 | 5, protectedSteps: number) =>
      Boolean(rank >= 1 && rank <= 5 && typeof protectedSteps === 'number'),
  },
  setup(props, { emit }) {
    const { t } = useI18n();
    const campaign = useCampaign();
    const expanded = ref(!props.collapsible);
    const rollToResist = ref(true);
    const contaminationProtected = ref<0 | 2 | 3>(campaign.data.character.contamination?.protectedSteps || 0);
    const contaminationRanks: Array<{ rank: 1 | 2 | 3 | 4 | 5; label: string }> = [
      { rank: 1, label: `${t('tracks.difficulty.1')} (1m)` },
      { rank: 2, label: `${t('tracks.difficulty.2')} (2m)` },
      { rank: 3, label: `${t('tracks.difficulty.3')} (1c)` },
      { rank: 4, label: `${t('tracks.difficulty.4')} (2c)` },
      { rank: 5, label: `${t('tracks.difficulty.5')} (3c)` },
    ];

    watch(
      () => props.activeSufferAlert,
      (val) => {
        if (val && !val.resolved) {
          expanded.value = true;
        }
      },
      { immediate: true }
    );

    const visibleMoves = computed(() =>
      SUFFER_MOVES.filter((m) => {
        if (m.target === 'vehicle') return props.vehicles.length > 0;
        if (m.target === 'companion') return props.companions.length > 0;
        return true;
      })
    );

    const vehicleOpts = computed(() => props.vehicles.map((v, idx) => ({ label: v.name, value: idx })));
    const companionOpts = computed(() => props.companions.map((c, idx) => ({ label: c.name, value: idx })));

    const currentVehicle = computed(() => props.vehicles[props.selectedVehicleIdx]);
    const currentCompanion = computed(() => props.companions[props.selectedCompanionIdx]);

    const currentMeterValue = (id: SufferMoveId): number => {
      if (id === 'endureHarm') return props.tracks.health.value;
      if (id === 'endureStress') return props.tracks.spirit.value;
      if (id === 'endureContamination') return getContaminationTotalTicks(campaign.data.character.contamination);
      if (id === 'sacrificeResources') return props.tracks.supply.value;
      if (id === 'loseMomentum') return props.tracks.momentum.value;
      if (id === 'withstandDamage') return currentVehicle.value?.value ?? 0;
      return currentCompanion.value?.value ?? 0;
    };

    const meterBadge = (id: SufferMoveId): string => {
      if (id === 'endureHarm') return `${props.tracks.health.value}/${props.tracks.health.max}`;
      if (id === 'endureStress') return `${props.tracks.spirit.value}/${props.tracks.spirit.max}`;
      if (id === 'endureContamination') {
        const cont = campaign.data.character.contamination;
        return `${getContaminationTotalTicks(cont)}/40m · ${cont?.blocks ?? 0}/5X`;
      }
      if (id === 'sacrificeResources') return `${props.tracks.supply.value}/${props.tracks.supply.max}`;
      if (id === 'loseMomentum') {
        const v = props.tracks.momentum.value;
        return v > 0 ? `+${v}` : `${v}`;
      }
      if (id === 'withstandDamage') {
        const v = currentVehicle.value;
        return v ? `${v.value}/${v.max}` : '0/0';
      }
      const c = currentCompanion.value;
      return c ? `${c.value}/${c.max}` : '0/0';
    };

    const moveImpactBadges = (id: SufferMoveId): string[] => {
      const out: string[] = [];
      if (id === 'endureHarm') {
        if (props.activeImpacts.wounded) out.push(t('impacts.items.Wounded'));
        if (props.activeImpacts.permanentlyHarmed) out.push(t('impacts.items.Permanently Harmed'));
      } else if (id === 'endureStress') {
        if (props.activeImpacts.shaken) out.push(t('impacts.items.Shaken'));
        if (props.activeImpacts.traumatized) out.push(t('impacts.items.Traumatized'));
      } else if (id === 'sacrificeResources') {
        if (props.activeImpacts.unprepared) out.push(t('impacts.items.Unprepared'));
      } else if (id === 'withstandDamage') {
        if (currentVehicle.value?.battered || props.activeImpacts.battered) out.push(t('impacts.items.Battered'));
        if (currentVehicle.value?.cursed || props.activeImpacts.cursed) out.push(t('impacts.items.Cursed'));
      }
      return out;
    };

    const formulaText = (move: ISufferMoveDef): string => {
      if (!move.rolls) return t('combat.suffer.noRoll');
      if (move.id === 'endureHarm') {
        const meterVal = props.tracks.health.value;
        const statVal = props.stats.iron;
        return t('combat.suffer.formulaMax', {
          meter: t('character.health'),
          meterVal,
          stat: t('stats.iron'),
          statVal,
          best: Math.max(meterVal, statVal),
        });
      }
      if (move.id === 'endureStress') {
        const meterVal = props.tracks.spirit.value;
        const statVal = props.stats.heart;
        return t('combat.suffer.formulaMax', {
          meter: t('character.spirit'),
          meterVal,
          stat: t('stats.heart'),
          statVal,
          best: Math.max(meterVal, statVal),
        });
      }
      if (move.id === 'withstandDamage') {
        return t('combat.suffer.formulaSingle', {
          meter: t('combat.suffer.integrity'),
          val: currentVehicle.value?.value ?? 0,
        });
      }
      return t('combat.suffer.formulaSingle', {
        meter: t('combat.suffer.companionHealth'),
        val: currentCompanion.value?.value ?? 0,
      });
    };

    const isCardEligible = (id: SufferMoveId): boolean =>
      Boolean(
        props.activeSufferAlert &&
          !props.activeSufferAlert.resolved &&
          !(props.activeSufferAlert.exclude || []).includes(id)
      );

    const isHighlighted = (id: SufferMoveId, sev: Severity): boolean =>
      Boolean(isCardEligible(id) && props.activeSufferAlert?.severity === sev);

    const severityLabel = (move: ISufferMoveDef, sev: Severity): string => {
      const base = t(`combat.suffer.severity.${sev}`);
      if (move.rolls && !rollToResist.value && currentMeterValue(move.id) - sev <= 0) {
        return `${base} · 🎲`;
      }
      return base;
    };

    const onSufferClick = (id: SufferMoveId, sev: Severity): void => {
      let assetIdx: number | undefined;
      if (id === 'withstandDamage') assetIdx = currentVehicle.value?.assetIdx;
      else if (id === 'companionHit') assetIdx = currentCompanion.value?.assetIdx;
      emit('suffer', id, sev, assetIdx, rollToResist.value);
    };

    return {
      expanded,
      rollToResist,
      contaminationProtected,
      contaminationRanks,
      severities: SEVERITIES,
      visibleMoves,
      vehicleOpts,
      companionOpts,
      currentMeterValue,
      meterBadge,
      moveImpactBadges,
      formulaText,
      isCardEligible,
      isHighlighted,
      severityLabel,
      onSufferClick,
    };
  },
});
</script>

<style lang="scss" scoped>
.suffer-collapse-header {
  border: 1px solid rgba(191, 97, 106, 0.35);
  background: rgba(191, 97, 106, 0.08);

  &--alert {
    border-color: $negative;
    background: rgba(191, 97, 106, 0.2);
  }
}

.suffer-card {
  border: 1px solid rgba(191, 97, 106, 0.55);
  background: rgba(191, 97, 106, 0.07);

  &--alert {
    border-color: $negative;
  }
}

.suffer-hint-banner {
  background: rgba(191, 97, 106, 0.22);
  border: 1px solid rgba(191, 97, 106, 0.75);
  color: #fff;
}

@keyframes sf-severity-pulse {
  0%,
  100% {
    box-shadow: 0 0 0 0 rgba(191, 97, 106, 0.75);
  }
  50% {
    box-shadow: 0 0 0 6px rgba(191, 97, 106, 0);
  }
}

.sf-severity-pulse {
  animation: sf-severity-pulse 1.3s ease-in-out infinite;
}
</style>
