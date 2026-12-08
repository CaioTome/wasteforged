<template>
  <div>
    <q-expansion-item
      :icon="`img:${icon.star(data.description)}`"
      header-class="star-header sf-header rounded-borders q-mb-sm"
      :label="data.name"
      :caption="$t('enums.sectorItem.Star')"
    >
      <div class="row q-mb-sm" v-if="controls">
        <controls class="col" @move="$emit('move', $event)" />
      </div>

      <div class="row q-col-gutter-xs q-mb-sm items-center">
        <i-input class="col-12 col-sm" :label="$t('common.name')" v-model="data.name" />
        <div class="col-auto row items-center no-wrap">
          <q-btn icon="mdi-dice-6" color="primary" flat dense @click="rerollCard">
            <q-tooltip>{{ $t('sector.rerollCard') }}</q-tooltip>
          </q-btn>
          <q-btn v-if="config.data.edit" icon="delete" flat dense @click="$emit('delete')" />
        </div>
      </div>
      <oracle-field-input
        class="q-mb-sm"
        :label="$t('common.description')"
        v-model="data.description"
        :options="climateOpts"
        :roll-fn="rollClimate"
      />
    </q-expansion-item>
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType, ref, watch } from 'vue';

import { IStar } from '../models';

import { useConfig } from 'src/store/config';

import { icon } from 'src/lib/icons';
import { generateStar } from 'src/lib/generators';
import { FO4_CLIMATE_CONDITIONS } from 'src/lib/fallout4Oracles';

import IInput from '../Widgets/IInput.vue';
import OracleFieldInput from '../Widgets/OracleFieldInput.vue';
import Controls from './Controls.vue';

export default defineComponent({
  components: { IInput, OracleFieldInput, Controls },
  name: 'SStar',
  props: {
    modelValue: {
      type: Object as PropType<IStar>,
      required: true,
    },
    controls: {
      type: Boolean,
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

    const config = useConfig();

    const climateOpts = FO4_CLIMATE_CONDITIONS;
    const rollClimate = (): string => {
      return climateOpts[Math.floor(Math.random() * climateOpts.length)];
    };

    const rerollCard = () => {
      const next = generateStar();
      data.value.name = next.name;
      data.value.description = next.description;
    };

    return {
      data,
      config,
      icon,
      climateOpts,
      rollClimate,
      rerollCard,
    };
  },
});
</script>

<style lang="sass">
.star-header
  background-color: var(--pip-bg-surface)
  border: 1px solid var(--pip-border)
  color: var(--pip-phosphor)
</style>
