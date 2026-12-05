<template>
  <div v-if="ui.combat.value" class="q-pa-md card-bg rounded-borders">
    <!-- Zone 1: Header -->
    <combat-header
      :in-control="ui.combat.value.inControl"
      :pending-bonus="ui.pendingNextMoveBonus.value"
      :adds="ui.combatAdds.value"
      :log-to-journal="ui.logToJournal.value"
      :roller-open="showRoller"
      :transient-conditions="ui.combat.value.transientConditions"
      @toggle-control="ui.toggleControl"
      @update:adds="(v) => (ui.combatAdds.value = v)"
      @update:logToJournal="(v) => (ui.logToJournal.value = v)"
      @toggle-roller="showRoller = !showRoller"
      @clear-condition="ui.clearTransientCondition"
    />

    <!-- Zone 2: Result Card (75% / 25%) -->
    <combat-result-card
      :entry="ui.currentEntry.value"
      :history="ui.history.value"
      :burn-preview="ui.burnPreview.value"
      :current-momentum="ui.campaign.data.character.tracks.momentum.value"
      :momentum-reset="ui.campaign.data.character.tracks.momentum.reset"
      :assets="ui.campaign.data.character.assets"
      @dismiss="ui.dismissResult"
      @burn="ui.burnMomentum"
      @select-choice="ui.selectChoice"
      @roll-oracle="ui.rollAlertOracle"
      @roll-twist="ui.triggerPayThePriceTwist"
      @trigger-contamination="scrollToSuffer"
      @focus-suffer="scrollToSuffer"
      @trigger-threshold="onTriggerThreshold"
      @mark-cursed="ui.markVehicleCursed"
    />

    <!-- Zone 3: 2-Column Responsive Grid -->
    <div class="row q-col-gutter-md">
      <!-- Left Column: Combat Actions + Collapsible Suffer Moves -->
      <div class="col-12 col-md-6">
        <combat-actions-section
          :in-control="ui.combat.value.inControl"
          :stats="ui.campaign.data.character.stats"
          :has-objectives="ui.combat.value.objectives.length > 0"
          :target-objective-name="ui.combat.value.objectives[ui.targetObjectiveIdx.value]?.name || ''"
          @roll="onRollCombatMove"
        />

        <div ref="sufferSectionRef">
          <suffer-moves-section
            :tracks="ui.campaign.data.character.tracks"
            :stats="ui.campaign.data.character.stats"
            :active-impacts="ui.activeImpacts.value"
            :vehicles="ui.vehicles.value"
            :companions="ui.companions.value"
            :selected-vehicle-idx="ui.selectedVehicleIdx.value"
            :selected-companion-idx="ui.selectedCompanionIdx.value"
            :active-suffer-alert="ui.activeSufferAlert.value"
            @suffer="onTriggerSufferMove"
            @suffer-contamination="onTriggerContaminationSuffer"
            @update:selected-vehicle-idx="(v) => (ui.selectedVehicleIdx.value = v)"
            @update:selected-companion-idx="(v) => (ui.selectedCompanionIdx.value = v)"
          />
        </div>
      </div>

      <!-- Right Column: Combat Objectives + Tension Clocks + Foes/Notes -->
      <div class="col-12 col-md-6">
        <combat-objectives-section
          :objectives="ui.combat.value.objectives"
          :target-idx="ui.targetObjectiveIdx.value"
          :in-control="ui.combat.value.inControl"
          :edit-mode="config.data.edit"
          @add="ui.addObjective"
          @remove="ui.removeObjective"
          @select-target="ui.setTargetObjective"
          @update-objective="ui.updateObjective"
          @decisive-action="onTakeDecisiveAction"
          @face-defeat="onFaceDefeat"
        />

        <combat-tension-clocks
          :clocks="ui.combat.value.tensionClocks || []"
          :edit-mode="config.data.edit"
          @add="ui.addTensionClock"
          @remove="ui.removeTensionClock"
          @advance="ui.advanceTensionClock"
          @update-mode="ui.updateTensionClockMode"
        />

        <combat-foes-notes
          :foes="ui.combat.value.foes || []"
          :notes="ui.combat.value.notes || ''"
          @add-foe="ui.addFoe"
          @remove-foe="ui.removeFoe"
          @update-foe="ui.updateFoe"
          @update:notes="(val) => (ui.combat.value.notes = val)"
        />
      </div>
    </div>

    <!-- Zone 4: Sticky Bottom Resource Bar -->
    <combat-resource-bar
      :tracks="ui.campaign.data.character.tracks"
      :active-impacts="ui.activeImpacts.value"
      :vehicles="ui.vehicles.value"
      :companions="ui.companions.value"
      @adjust-meter="ui.adjustMeter"
      @adjust-momentum="ui.adjustMomentum"
      @adjust-asset="ui.adjustAssetTrack"
    />
  </div>
</template>

<script lang="ts">
import { defineComponent, nextTick, ref } from 'vue';
import { useConfig } from 'src/store/config';
import { showRoller } from 'src/lib/ui';
import { CombatMoveId, Severity, StatKey, SufferMoveId, ThresholdMoveId } from './types';
import { useCombatUi } from './useCombatUi';

import CombatHeader from './CombatHeader.vue';
import CombatResultCard from './CombatResultCard.vue';
import CombatActionsSection from './CombatActionsSection.vue';
import SufferMovesSection from './SufferMovesSection.vue';
import CombatObjectivesSection from './CombatObjectivesSection.vue';
import CombatTensionClocks from './CombatTensionClocks.vue';
import CombatFoesNotes from './CombatFoesNotes.vue';
import CombatResourceBar from './CombatResourceBar.vue';

export default defineComponent({
  name: 'CombatPanel',
  components: {
    CombatHeader,
    CombatResultCard,
    CombatActionsSection,
    SufferMovesSection,
    CombatObjectivesSection,
    CombatTensionClocks,
    CombatFoesNotes,
    CombatResourceBar,
  },
  setup() {
    const config = useConfig();
    const ui = useCombatUi();
    const sufferSectionRef = ref<HTMLElement | null>(null);

    const scrollToSuffer = (): void => {
      sufferSectionRef.value?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };

    const scrollToTop = (): void => {
      void nextTick(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    };

    const onRollCombatMove = (moveId: CombatMoveId, stat: StatKey): void => {
      ui.rollCombatMove(moveId, stat);
      scrollToTop();
    };

    const onTriggerSufferMove = (
      moveId: SufferMoveId,
      severity: Severity,
      assetIdx?: number,
      rollToResist?: boolean
    ): void => {
      ui.triggerSufferMove(moveId, severity, assetIdx, { rollToResist });
      scrollToTop();
    };

    const onTriggerContaminationSuffer = (rank: 1 | 2 | 3 | 4 | 5, protectedSteps: number): void => {
      ui.triggerContaminationSuffer(rank, protectedSteps);
      scrollToTop();
    };

    const onTriggerThreshold = (moveId: ThresholdMoveId, assetIdx?: number, groupId?: string): void => {
      ui.triggerThresholdMove(moveId, assetIdx, groupId);
      scrollToTop();
    };

    const onTakeDecisiveAction = (idx: number): void => {
      ui.takeDecisiveAction(idx);
      scrollToTop();
    };

    const onFaceDefeat = (idx: number): void => {
      ui.faceDefeat(idx);
      scrollToTop();
    };

    return {
      config,
      ui,
      showRoller,
      sufferSectionRef,
      scrollToSuffer,
      onRollCombatMove,
      onTriggerSufferMove,
      onTriggerContaminationSuffer,
      onTriggerThreshold,
      onTakeDecisiveAction,
      onFaceDefeat,
    };
  },
});
</script>
