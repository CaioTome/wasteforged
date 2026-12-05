<template>
  <q-dialog
    :model-value="modelValue"
    @update:model-value="(val) => $emit('update:modelValue', Boolean(val))"
    :maximized="$q.screen.lt.sm"
  >
    <q-card class="card-bg suffer-dialog-card" style="width: 720px; max-width: 96vw">
      <q-bar class="bg-dark text-white">
        <q-icon name="mdi-alert" color="negative" />
        <div class="text-subtitle1 text-weight-bold sf-header q-ml-xs">{{ $t('combat.suffer.title') }}</div>
        <q-space />
        <q-btn dense flat icon="close" @click="$emit('update:modelValue', false)" />
      </q-bar>

      <q-card-section class="q-pa-md scroll" style="max-height: 82vh">
        <combat-result-card
          v-if="ui.currentEntry.value"
          :entry="ui.currentEntry.value"
          :history="[]"
          :burn-preview="ui.burnPreview.value"
          :current-momentum="ui.campaign.data.character.tracks.momentum.value"
          :momentum-reset="ui.campaign.data.character.tracks.momentum.reset"
          :assets="ui.campaign.data.character.assets"
          @dismiss="ui.dismissResult"
          @burn="ui.burnMomentum"
          @select-choice="ui.selectChoice"
          @roll-oracle="ui.rollAlertOracle"
          @roll-twist="ui.triggerPayThePriceTwist"
          @trigger-threshold="ui.triggerThresholdMove"
          @mark-cursed="ui.markVehicleCursed"
        />

        <suffer-moves-section
          :tracks="ui.campaign.data.character.tracks"
          :stats="ui.campaign.data.character.stats"
          :active-impacts="ui.activeImpacts.value"
          :vehicles="ui.vehicles.value"
          :companions="ui.companions.value"
          :selected-vehicle-idx="ui.selectedVehicleIdx.value"
          :selected-companion-idx="ui.selectedCompanionIdx.value"
          :active-suffer-alert="ui.activeSufferAlert.value"
          :collapsible="false"
          :highlight-move="initialMove"
          @suffer="onSuffer"
          @suffer-contamination="onSufferContamination"
          @update:selected-vehicle-idx="(v) => (ui.selectedVehicleIdx.value = v)"
          @update:selected-companion-idx="(v) => (ui.selectedCompanionIdx.value = v)"
        />
      </q-card-section>
    </q-card>
  </q-dialog>
</template>

<script lang="ts">
import { defineComponent, PropType } from 'vue';
import { Severity, SufferMoveId } from './types';
import { useCombatUi } from './useCombatUi';
import CombatResultCard from './CombatResultCard.vue';
import SufferMovesSection from './SufferMovesSection.vue';

export default defineComponent({
  name: 'SufferMoveDialog',
  components: { CombatResultCard, SufferMovesSection },
  props: {
    modelValue: { type: Boolean, default: false },
    initialMove: { type: String as PropType<SufferMoveId | undefined>, default: undefined },
  },
  emits: ['update:modelValue'],
  setup() {
    const ui = useCombatUi();

    const onSuffer = (moveId: SufferMoveId, severity: Severity, assetIdx?: number, rollToResist?: boolean): void => {
      ui.triggerSufferMove(moveId, severity, assetIdx, { rollToResist });
    };

    const onSufferContamination = (rank: 1 | 2 | 3 | 4 | 5, protectedSteps: number): void => {
      ui.triggerContaminationSuffer(rank, protectedSteps);
    };

    return {
      ui,
      onSuffer,
      onSufferContamination,
    };
  },
});
</script>
