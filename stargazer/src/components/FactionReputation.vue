<template>
  <q-card class="card-bg q-mb-md wf-tactical-card" flat bordered>
    <q-card-section class="row items-center justify-between bg-secondary q-py-xs q-px-sm">
      <div class="row items-center q-gutter-xs col">
        <span class="text-h6 sf-header ellipsis">{{ data.name || $t('faction.unnamed') }}</span>
      </div>
      <div class="row items-center q-gutter-xs col-shrink">
        <q-badge outline color="primary" class="wf-mono">
          {{ $t('reputation.fame') }}: {{ fameBoxes }}/10
        </q-badge>
        <q-badge outline color="warning" class="wf-mono">
          {{ $t('reputation.infamy') }}: {{ infamyBoxes }}/10
        </q-badge>
      </div>
    </q-card-section>

    <q-card-section class="q-pa-sm q-gutter-y-sm">
      <!-- Fama -->
      <div>
        <div class="row items-center justify-between q-mb-xs">
          <div class="row items-center q-gutter-xs">
            <q-icon name="mdi-star" size="xs" class="rep-fame-icon" />
            <span class="text-subtitle2 sf-header">{{ $t('reputation.fame') }}</span>
          </div>
          <q-badge outline color="grey-4" class="wf-mono">{{ fameTicks }}/40m</q-badge>
        </div>
        <div class="row no-wrap items-center justify-between overflow-auto">
          <q-btn
            icon="remove"
            flat
            dense
            :size="btnSize"
            :aria-label="$t('reputation.removeTicks', { track: $t('reputation.fame') })"
            @click="adjustTrack('fame', -1)"
          />
          <q-btn
            v-for="(value, index) in reputation.fame.boxes"
            :key="`fame-${index}`"
            flat
            dense
            :size="btnSize"
            :icon="boxIcon(value)"
            :class="value > 0 ? 'rep-fame-active' : ''"
            @click="toggleBox('fame', index)"
          />
          <q-btn
            icon="add"
            flat
            dense
            :size="btnSize"
            :aria-label="$t('reputation.addTicks', { track: $t('reputation.fame') })"
            @click="adjustTrack('fame', 1)"
          />
        </div>
      </div>

      <q-separator />

      <!-- Infâmia -->
      <div>
        <div class="row items-center justify-between q-mb-xs">
          <div class="row items-center q-gutter-xs">
            <q-icon name="mdi-skull" size="xs" class="rep-infamy-icon" />
            <span class="text-subtitle2 sf-header">{{ $t('reputation.infamy') }}</span>
          </div>
          <q-badge outline color="grey-4" class="wf-mono">{{ infamyTicks }}/40m</q-badge>
        </div>
        <div class="row no-wrap items-center justify-between overflow-auto">
          <q-btn
            icon="remove"
            flat
            dense
            :size="btnSize"
            :aria-label="$t('reputation.removeTicks', { track: $t('reputation.infamy') })"
            @click="adjustTrack('infamy', -1)"
          />
          <q-btn
            v-for="(value, index) in reputation.infamy.boxes"
            :key="`infamy-${index}`"
            flat
            dense
            :size="btnSize"
            :icon="boxIcon(value)"
            :class="value > 0 ? 'rep-infamy-active' : ''"
            @click="toggleBox('infamy', index)"
          />
          <q-btn
            icon="add"
            flat
            dense
            :size="btnSize"
            :aria-label="$t('reputation.addTicks', { track: $t('reputation.infamy') })"
            @click="adjustTrack('infamy', 1)"
          />
        </div>
      </div>

      <!-- Escala invertida (Problemático = 1m .. Épico = 3c) -->
      <div class="row justify-center items-center q-pt-xs">
        <q-btn-toggle
          dense
          flat
          no-caps
          :size="btnSize"
          v-model="selectedRank"
          :options="rankOpts"
        />
      </div>
    </q-card-section>
  </q-card>
</template>

<script lang="ts">
import { computed, defineComponent, PropType, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useQuasar } from 'quasar';

import { IFaction, IFactionReputation } from 'src/components/models';
import { boxIcon } from 'src/lib/tracks';
import {
  REPUTATION_TICKS,
  adjustReputationTicks,
  getReputationFilledBoxes,
  getReputationTotalTicks,
  normalizeFactionReputation,
} from 'src/lib/wasteforgedHelpers';

export default defineComponent({
  name: 'FactionReputation',
  props: {
    modelValue: {
      type: Object as PropType<IFaction>,
      required: true,
    },
  },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    const $q = useQuasar();
    const { t } = useI18n();

    const data = ref(props.modelValue);
    const ensureReputation = (faction: IFaction): IFactionReputation => {
      if (!faction.reputation) {
        faction.reputation = normalizeFactionReputation();
      }
      return faction.reputation;
    };

    ensureReputation(data.value);

    watch(
      () => props.modelValue,
      (next) => {
        data.value = next;
        ensureReputation(data.value);
      },
      { deep: true }
    );

    const reputation = computed((): IFactionReputation => ensureReputation(data.value));
    const selectedRank = ref<1 | 2 | 3 | 4 | 5>(1);

    const fameTicks = computed(() => getReputationTotalTicks(reputation.value.fame));
    const infamyTicks = computed(() => getReputationTotalTicks(reputation.value.infamy));
    const fameBoxes = computed(() => getReputationFilledBoxes(reputation.value.fame));
    const infamyBoxes = computed(() => getReputationFilledBoxes(reputation.value.infamy));

    const emitUpdate = () => emit('update:modelValue', data.value);

    const toggleBox = (kind: 'fame' | 'infamy', index: number) => {
      const track = reputation.value[kind];
      track.boxes[index] = track.boxes[index] >= 4 ? 0 : track.boxes[index] + 1;
      emitUpdate();
    };

    const adjustTrack = (kind: 'fame' | 'infamy', direction: 1 | -1) => {
      const ticks = REPUTATION_TICKS[selectedRank.value] || 1;
      adjustReputationTicks(reputation.value[kind], direction * ticks);
      emitUpdate();
    };

    const rankOpts = computed(() => [
      { label: `${t('tracks.difficulty.1')} (1m)`, value: 1 },
      { label: `${t('tracks.difficulty.2')} (2m)`, value: 2 },
      { label: `${t('tracks.difficulty.3')} (1c)`, value: 3 },
      { label: `${t('tracks.difficulty.4')} (2c)`, value: 4 },
      { label: `${t('tracks.difficulty.5')} (3c)`, value: 5 },
    ]);

    const btnSize = computed(() => ($q.screen.lt.sm ? 'sm' : 'md'));

    return {
      data,
      reputation,
      selectedRank,
      fameTicks,
      infamyTicks,
      fameBoxes,
      infamyBoxes,
      rankOpts,
      btnSize,
      boxIcon,
      toggleBox,
      adjustTrack,
    };
  },
});
</script>

<style lang="scss" scoped>
.rep-fame-icon,
.rep-fame-active {
  color: var(--wf-primary-color, #18ff62);
}

.rep-infamy-icon,
.rep-infamy-active {
  color: var(--wf-hazard-color, #ff7043);
}
</style>
