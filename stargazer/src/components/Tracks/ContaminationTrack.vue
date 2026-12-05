<template>
  <div class="q-pa-sm card-bg rounded-borders wf-tactical-card">
    <div class="row items-center justify-between q-gutter-xs q-mb-xs">
      <div class="row items-center q-gutter-xs">
        <q-icon name="mdi-radioactive" color="light-green-5" size="sm" />
        <span class="text-h5 sf-header">Contaminação</span>
        <q-badge class="wf-mono" :color="data.blocks >= 4 ? 'negative' : 'secondary'" text-color="white">
          {{ data.blocks }}/5 X
          <template v-if="ghoulIgnored > 0"> ({{ ghoulIgnored }} ign.)</template>
        </q-badge>
        <q-badge outline color="grey-4" class="wf-mono">{{ totalTicks }}/40m</q-badge>
      </div>

      <div class="row items-center q-gutter-xs">
        <q-btn-toggle
          dense
          unelevated
          no-caps
          size="xs"
          toggle-color="positive"
          :model-value="data.protectedSteps || 0"
          @update:model-value="(val) => setProtected(val as 0 | 2 | 3)"
          :options="[
            { label: 'Exposto', value: 0 },
            { label: 'Protegido (-2)', value: 2 },
            { label: 'Blindado (-3)', value: 3 },
          ]"
        />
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

    <div class="row items-center justify-between q-gutter-xs q-mt-sm">
      <div class="row items-center q-gutter-xs">
        <q-btn
          outline
          dense
          no-caps
          size="sm"
          color="positive"
          icon="mdi-medical-bag"
          label="Curar Contaminação (-1X ou -1 caixa)"
          :disable="data.blocks === 0 && totalTicks === 0"
          @click="treatContamination(0)"
        />
        <q-btn
          outline
          dense
          no-caps
          size="sm"
          color="info"
          icon="mdi-flask-outline"
          label="Usar RadAway (-1 caixa extra)"
          :disable="data.blocks === 0 && totalTicks === 0"
          @click="treatContamination(1)"
        />
      </div>
      <span v-if="effectiveDiff === 0" class="text-caption text-positive wf-mono">
        Exposição anulada pela proteção
      </span>
    </div>

    <div v-if="showNotes" class="q-mt-sm">
      <i-input v-model="data.notes" autogrow :label="$t('common.notes')" @update:model-value="updateValue" />
    </div>

    <!-- Modal de Escolha do Ghoul (1x/cena) -->
    <q-dialog v-model="showGhoulChoice" persistent>
      <q-card class="card-bg" style="min-width: 320px; max-width: 92vw">
        <q-card-section class="bg-secondary row items-center q-gutter-xs">
          <q-icon name="mdi-radioactive" color="light-green-5" size="sm" />
          <div class="text-h6 sf-header">Metabolismo Irradiado (Ghoul — 1×/cena)</div>
        </q-card-section>
        <q-card-section class="text-body2">
          A Trilha de Contaminação completou 40 marcas. Você pode zerar a barra e usar <b>Metabolismo Irradiado</b> uma vez nesta cena para recuperar <b>+1 Saúde</b>, ou marcar <b>+1 Bloqueio (X)</b> normalmente.
        </q-card-section>
        <q-card-actions align="right">
          <q-btn flat color="warning" label="Marcar +1 Bloqueio (X)" @click="resolveGhoulChoice(false)" />
          <q-btn unelevated color="positive" label="Recuperar +1 Saúde (1×/cena)" @click="resolveGhoulChoice(true)" />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- Modal de Colapso Celular / Surto Feral (5 Bloqueios X) -->
    <q-dialog v-model="showCollapseDialog">
      <q-card class="card-bg" style="min-width: 340px; max-width: 94vw">
        <q-card-section class="bg-negative text-white row items-center justify-between">
          <div class="text-h6 sf-header">
            {{ isGhoul ? '☣ SURTO FERAL (5/5 Bloqueios X)' : '☣ COLAPSO CELULAR (5/5 Bloqueios X)' }}
          </div>
          <q-btn flat dense icon="close" @click="showCollapseDialog = false" />
        </q-card-section>
        <q-card-section class="text-body2 q-gutter-y-sm">
          <div v-if="isGhoul">
            Sua Contaminação atingiu o limite máximo com 5 Bloqueios (X). Role <b>+Carisma</b> para resistir ao <b>Surto Feral</b>!
          </div>
          <div v-else>
            Sua Contaminação atingiu o limite máximo com 5 Bloqueios (X). Role <b>+Corpo</b> ou <b>+Carisma</b> para resistir ao <b>Colapso Celular</b>!
          </div>

          <div v-if="collapseRollText" class="q-pa-sm rounded-borders bg-dark text-subtitle2 wf-mono">
            {{ collapseRollText }}
          </div>
        </q-card-section>
        <q-card-actions align="right">
          <q-btn
            v-if="!isGhoul"
            outline
            color="warning"
            label="Rolar +Corpo"
            @click="rollCollapse('iron', 'Corpo')"
          />
          <q-btn outline color="primary" label="Rolar +Carisma" @click="rollCollapse('heart', 'Carisma')" />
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
  GHOUL_ASSET_ID,
  addContaminationTicks,
  applyContaminationTreatment,
  clampHealthToContamination,
  findCharacterAsset,
  getContaminationTotalTicks,
  getEffectiveMaxHealth,
  getGhoulIgnoredBlocks,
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
    const ghoulAsset = computed(() => findCharacterAsset(campaign.data.character, GHOUL_ASSET_ID));
    const isGhoul = computed(() => Boolean(ghoulAsset.value));
    const ghoulIgnored = computed(() => getGhoulIgnoredBlocks(campaign.data.character));

    const effectiveDiff = computed((): number => {
      const prot = data.value.protectedSteps || 0;
      if (prot === 0) return data.value.difficulty;
      if (data.value.difficulty === 5) return Math.max(1, data.value.difficulty - prot);
      return Math.max(0, data.value.difficulty - prot);
    });

    const showGhoulChoice = ref(false);
    const showCollapseDialog = ref(false);
    const collapseRollText = ref('');

    const setProtected = (val: 0 | 2 | 3) => {
      data.value.protectedSteps = val;
      updateValue();
    };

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
      const eff = effectiveDiff.value;
      if (eff === 0) {
        $q.notify({ message: 'Exposição bloqueada pela proteção (-2/-3 ranques).', color: 'positive', timeout: 1500 });
        return;
      }
      const ticks = CONTAMINATION_TICKS[eff] || 1;
      const res = addContaminationTicks(campaign.data.character, ticks);
      if (res.cellularCollapseTriggered) {
        collapseRollText.value = '';
        showCollapseDialog.value = true;
      } else if (res.canChooseGhoulMetabolism) {
        showGhoulChoice.value = true;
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

    const resolveGhoulChoice = (healInstead: boolean) => {
      const char = campaign.data.character;
      if (healInstead) {
        if (ghoulAsset.value) ghoulAsset.value.ghoulMetabolismUsed = true;
        const maxH = getEffectiveMaxHealth(char);
        char.tracks.health.value = Math.min(maxH, char.tracks.health.value + 1);
        $q.notify({ message: 'Metabolismo Irradiado: +1 Saúde (1×/cena).', color: 'positive', timeout: 1800 });
      } else {
        data.value.blocks = Math.min(5, data.value.blocks + 1);
        clampHealthToContamination(char);
        if (data.value.blocks >= 5) {
          collapseRollText.value = '';
          showCollapseDialog.value = true;
        }
      }
      showGhoulChoice.value = false;
      updateValue();
    };

    const treatContamination = (extraBoxes: number) => {
      const { removedBlocks, removedTicks } = applyContaminationTreatment(campaign.data.character, extraBoxes);
      const parts: string[] = [];
      if (removedBlocks > 0) parts.push(`-${removedBlocks} Bloqueio(s) X`);
      if (removedTicks > 0) parts.push(`-${removedTicks} marca(s)`);
      $q.notify({
        message: parts.length ? `Tratamento aplicado: ${parts.join(' e ')}.` : 'Nenhuma contaminação para remover.',
        color: 'positive',
        timeout: 1800,
      });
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
      ghoulIgnored,
      isGhoul,
      effectiveDiff,
      btnSize,
      diffOpts,
      boxIcon,
      showNotes,
      notesIcon,
      showGhoulChoice,
      showCollapseDialog,
      collapseRollText,
      setProtected,
      adjustBlocks,
      toggleBox,
      increment,
      decrement,
      resolveGhoulChoice,
      treatContamination,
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
