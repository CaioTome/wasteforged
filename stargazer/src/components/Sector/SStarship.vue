<template>
  <div>
    <q-expansion-item
      :icon="`img:${icon.starship()}`"
      header-class="starship-header sf-header rounded-borders q-mb-sm"
      :label="data.name"
      :caption="$t('oracles.categories.starship')"
    >
      <controls v-if="controls" @move="$emit('move', $event)" />
      <div class="row q-col-gutter-xs q-mb-sm items-center">
        <name-input kind="starship" class="col-12 col-sm-4" :label="$t('common.name')" v-model="data.name" />
        <oracle-field-input
          class="col-12 col-sm-4"
          :label="$t('oracles.fields.class')"
          v-model="data.class"
          oracle-id="Starforged/Oracles/Starships/Type"
        />
        <oracle-field-input
          class="col-12 col-sm"
          :label="$t('oracles.fields.fleet')"
          v-model="data.fleet"
          oracle-id="Starforged/Oracles/Starships/Fleet"
        />
        <div class="col-auto row items-center no-wrap">
          <q-btn icon="mdi-dice-6" color="primary" flat dense @click="rerollCard">
            <q-tooltip>{{ $t('sector.rerollCard') }}</q-tooltip>
          </q-btn>
          <q-btn v-if="config.data.edit" icon="delete" flat dense @click="$emit('delete')" />
        </div>
      </div>

      <div class="row q-col-gutter-xs q-mb-sm items-center">
        <oracle-field-input
          class="col-12 col-sm"
          :label="$t('oracles.fields.firstLook')"
          v-model="data.firstLook"
          oracle-id="Starforged/Oracles/Starships/First_Look"
        />
        <q-select
          class="col-12 col-sm-4"
          :label="$t('oracles.categories.faction')"
          v-model="faction"
          :options="campaignFactionOpts"
          map-options
          emit-value
          dense
          outlined
        />
      </div>

      <div class="row q-col-gutter-xs q-mb-sm">
        <oracle-field-input
          class="col-12 col-sm"
          :label="$t('oracles.fields.initialContact')"
          v-model="data.initialContact"
          oracle-id="Starforged/Oracles/Starships/Initial_Contact"
        />
        <oracle-field-input
          class="col-12 col-sm"
          :label="$t('oracles.fields.mission')"
          v-model="data.mission"
          :oracle-id="`Starforged/Oracles/Starships/Mission/${region || ERegion.Terminus}`"
        />
      </div>

      <i-input class="q-mb-sm" :label="$t('common.notes')" v-model="data.notes" autogrow />
    </q-expansion-item>
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType, ref, watch, computed } from 'vue';
import { useI18n } from 'vue-i18n';

import { ERegion, IStarship } from '../models';

import { useCampaign } from 'src/store/campaign';
import { useConfig } from 'src/store/config';

import { icon } from 'src/lib/icons';
import { generateStarship } from 'src/lib/generators';

import Controls from './Controls.vue';
import IInput from '../Widgets/IInput.vue';
import NameInput from '../Widgets/NameInput.vue';
import OracleFieldInput from '../Widgets/OracleFieldInput.vue';

export default defineComponent({
  components: { IInput, NameInput, OracleFieldInput, Controls },
  name: 'SStarship',
  props: {
    modelValue: {
      type: Object as PropType<IStarship>,
      required: true,
    },
    controls: {
      type: Boolean,
    },
    region: {
      type: String,
      default: ERegion.Terminus,
    },
  },
  emits: ['update:modelValue', 'delete', 'move'],
  setup(props, { emit }) {
    const data = ref(props.modelValue);
    watch(
      () => props.modelValue,
      () => (data.value = props.modelValue),
      { deep: true }
    );
    watch(
      () => data.value,
      () => emit('update:modelValue', data.value),
      { deep: true }
    );

    const { t } = useI18n();

    const faction = computed({
      get(): string {
        if (!data.value.factionId) {
          return '';
        }
        return useCampaign().data.factions.some((x) => x.id === data.value.factionId)
          ? data.value.factionId
          : '';
      },

      set(value: string) {
        data.value.factionId = value || '';
      },
    });

    const campaignFactionOpts = computed((): Array<{ label: string; value: string }> => [
      { label: t('common.none'), value: '' },
      ...useCampaign().data.factions.map((x) => ({ label: x.name, value: x.id })),
    ]);

    if (data.value.factionId === undefined) data.value.factionId = '';

    const rerollCard = () => {
      const next = generateStarship(props.region);
      Object.assign(data.value, next, {
        factionId: data.value.factionId,
        notes: data.value.notes,
      });
    };

    const config = useConfig();
    return {
      data,
      config,
      ERegion,
      icon,
      faction,
      campaignFactionOpts,
      rerollCard,
    };
  },
});
</script>

<style lang="sass">
.starship-header
  background-color: var(--pip-bg-surface)
  border: 1px solid var(--pip-border)
  color: var(--pip-phosphor)
</style>
