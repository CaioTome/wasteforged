<template>
  <div class="q-pa-sm card-bg rounded-borders wf-tactical-card">
    <div class="row items-center justify-between q-gutter-xs q-mb-xs">
      <div class="row items-center q-gutter-xs">
        <q-icon name="mdi-radioactive" color="light-green-5" size="sm" />
        <span class="text-h5 sf-header">{{ $t('character.contamination') }}</span>
        <q-badge class="wf-mono" :color="data.blocks >= 4 ? 'negative' : 'secondary'" text-color="white">
          {{ data.blocks }}/5 X
        </q-badge>
        <q-badge outline color="grey-4" class="wf-mono">{{ totalTicks }}/40m</q-badge>
      </div>

      <div class="row items-center q-gutter-xs">
        <q-btn
          dense
          flat
          round
          size="xs"
          icon="remove"
          @click="adjustBlocks(-1)"
          :disable="data.blocks <= 0"
        >
          <q-tooltip>Remover 1 Bloqueio (X)</q-tooltip>
        </q-btn>
        <q-btn
          dense
          flat
          round
          size="xs"
          icon="add"
          @click="adjustBlocks(1)"
          :disable="data.blocks >= 5"
        >
          <q-tooltip>Adicionar 1 Bloqueio (X)</q-tooltip>
        </q-btn>
      </div>
    </div>

    <div class="row no-wrap items-center justify-between overflow-auto">
      <q-btn icon="remove" flat dense :size="btnSize" @click="decrement" />
      <q-btn
        v-for="(value, index) in data.boxes"
        :key="`cont-${index}`"
        flat
        dense
        :size="btnSize"
        :icon="boxIcon(value)"
        :class="value > 0 ? 'contamination-box-active' : ''"
        @click="toggleBox(index)"
      />
      <q-btn icon="add" flat dense :size="btnSize" @click="increment" />
    </div>

    <div class="row justify-center items-center q-mt-xs q-gutter-xs">
      <q-btn-toggle
        dense
        flat
        no-caps
        :size="btnSize"
        v-model="data.difficulty"
        :options="diffOpts"
        @update:model-value="updateValue"
      />
      <q-btn :icon="notesIcon" flat dense :size="btnSize" @click="showNotes = !showNotes" />
    </div>

    <div v-if="showNotes" class="q-mt-sm">
      <i-input v-model="data.notes" autogrow :label="$t('common.notes')" @update:model-value="updateValue" />
    </div>

    <!-- Modal de Colapso Celular (5 Bloqueios X) -->
    <q-dialog v-model="showCollapseDialog">
      <q-card class="card-bg" style="min-width: 340px; max-width: 94vw">
        <q-card-section class="bg-negative text-white row items-center justify-between">
          <div class="text-h6 sf-header">
            ☣ COLAPSO CELULAR (5/5 Bloqueios X)
          </div>
          <q-btn flat dense icon="close" @click="showCollapseDialog = false" />
        </q-card-section>
        <q-card-section class="text-body2 q-gutter-y-sm">
          <div>
            Sua Radiação atingiu o limite máximo com 5 Bloqueios (X). Role <b>+Ferro</b> ou <b>+Coração</b> para resistir ao <b>Colapso Celular</b>!
          </div>

          <div v-if="collapseRollText" class="q-pa-sm rounded-borders bg-dark text-subtitle2 wf-mono">
            {{ collapseRollText }}
          </div>
        </q-card-section>
        <q-card-actions align="right">
          <q-btn
            outline
            color="warning"
            label="Rolar +Ferro"
            @click="rollCollapse('iron', 'Ferro')"
          />
          <q-btn outline color="primary" label="Rolar +Coração" @click="rollCollapse('heart', 'Coração')" />
          <q-btn flat label="Fechar" @click="showCollapseDialog = false" />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, PropType, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useQuasar } from 'quasar';

import { IContaminationTrack, IStats } from 'src/components/models';
import { useCampaign } from 'src/store/campaign';
import { boxIcon } from 'src/lib/tracks';
import { moveRoll } from 'src/lib/roll';
import {
  CONTAMINATION_TICKS,
  addContaminationTicks,
  clampHealthToContamination,
  getContaminationTotalTicks,
} from 'src/lib/wasteforgedHelpers';
import IInput from 'src/components/Widgets/IInput.vue';

export default defineComponent({
  name: 'ContaminationTrack',
  components: { IInput },
  props: {
    modelValue: {
      type: Object as PropType<IContaminationTrack>,
      required: true,
    },
  },
  emits: ['update:modelValue'],
  setup(props, ctx) {
    const campaign = useCampaign();
    const $q = useQuasar();
    const { t } = useI18n();

    const data = ref(props.modelValue);
    watch(
      () => props.modelValue,
      () => (data.value = props.modelValue),
      { deep: true }
    );

    const updateValue = () => ctx.emit('update:modelValue', data.value);

    const totalTicks = computed(() => getContaminationTotalTicks(data.value));

    const showCollapseDialog = ref(false);
    const collapseRollText = ref('');

    const adjustBlocks = (delta: number) => {
      data.value.blocks = Math.max(0, Math.min(5, (data.value.blocks || 0) + delta));
      clampHealthToContamination(campaign.data.character);
      updateValue();
    };

    const toggleBox = (index: number) => {
      data.value.boxes[index] = data.value.boxes[index] >= 4 ? 0 : data.value.boxes[index] + 1;
      updateValue();
    };

    const increment = () => {
      const ticks = CONTAMINATION_TICKS[data.value.difficulty] || 1;
      const res = addContaminationTicks(campaign.data.character, ticks);
      if (res.cellularCollapseTriggered) {
        collapseRollText.value = '';
        showCollapseDialog.value = true;
      }
      updateValue();
    };

    const decrement = () => {
      let ticks = CONTAMINATION_TICKS[data.value.difficulty] || 1;
      const arr = data.value.boxes;
      for (let i = arr.length - 1; i >= 0 && ticks > 0; i--) {
        while (arr[i] > 0 && ticks > 0) {
          arr[i]--;
          ticks--;
        }
      }
      updateValue();
    };

    const rollCollapse = (statKey: keyof IStats, statLabel: string) => {
      const char = campaign.data.character;
      const r = moveRoll(char.stats[statKey], 0, char.tracks.momentum.value);
      const outcome =
        r.result === 'Strong Hit'
          ? 'Sucesso Forte'
          : r.result === 'Weak Hit'
          ? 'Sucesso Fraco'
          : 'Falha';
      const matchTxt = r.challenge.match ? ' (PAR!)' : '';
      collapseRollText.value = `${statLabel} (+${char.stats[statKey]}): ${r.action.score} vs [${r.challenge.die1.roll}, ${r.challenge.die2.roll}] → ${outcome}${matchTxt}`;
    };

    const diffOpts = computed(() => [
      { label: `${t('tracks.difficulty.1')} (1m)`, value: 1 },
      { label: `${t('tracks.difficulty.2')} (2m)`, value: 2 },
      { label: `${t('tracks.difficulty.3')} (1c)`, value: 3 },
      { label: `${t('tracks.difficulty.4')} (2c)`, value: 4 },
      { label: `${t('tracks.difficulty.5')} (3c)`, value: 5 },
    ]);

    const btnSize = computed(() => ($q.screen.lt.sm ? 'sm' : 'md'));
    const showNotes = ref(false);
    const notesIcon = computed(() => (showNotes.value ? 'mdi-note' : 'mdi-note-outline'));

    return {
      data,
      totalTicks,
      btnSize,
      diffOpts,
      boxIcon,
      showNotes,
      notesIcon,
      showCollapseDialog,
      collapseRollText,
      adjustBlocks,
      toggleBox,
      increment,
      decrement,
      rollCollapse,
      updateValue,
    };
  },
});
</script>

<style lang="scss" scoped>
.contamination-box-active {
  color: var(--wf-hazard-color, #8bc34a);
}
</style>
