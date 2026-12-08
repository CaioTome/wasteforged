<template>
  <div>
    <q-expansion-item
      :icon="`img:${icon.planet(data.name || data.description || data.type)}`"
      header-class="planet-header sf-header rounded-borders q-mb-sm"
      :label="data.name"
      :caption="$t('enums.sectorItem.Planet')"
    >
      <controls v-if="controls" @move="$emit('move', $event)" />
      <div class="row q-col-gutter-xs q-mb-sm items-center">
        <name-input kind="planet" :planet-class="data.type" class="col-12 col-sm" :label="$t('common.name')" v-model="data.name" />
        <q-select
          class="col-grow col-sm-auto"
          :label="$t('common.type')"
          v-model="data.type"
          :options="planetClassOpts"
          map-options
          emit-value
          outlined
          dense
        />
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
        :options="descriptionOpts"
        :roll-fn="rollDescription"
        autogrow
      />

      <div class="row q-gutter-sm justify-between q-mb-sm" v-if="$q.screen.gt.xs">
        <oracle-field-input
          class="col"
          :label="$t('oracles.fields.atmosphere')"
          v-model="data.atmosphere"
          :oracle-id="`${planetBase}/Atmosphere`"
        />
        <oracle-field-input
          class="col"
          :label="$t('oracles.fields.settlements')"
          v-model="data.settlements"
          :oracle-id="`${planetBase}/Settlements/${region || ERegion.Terminus}`"
        />
        <oracle-field-input
          class="col"
          :label="$t('oracles.fields.life')"
          v-model="data.life"
          :oracle-id="`${planetBase}/Life`"
        />
      </div>
      <div v-else>
        <div class="row q-gutter-sm justify-between q-mb-sm">
          <oracle-field-input
            class="col"
            :label="$t('oracles.fields.atmosphere')"
            v-model="data.atmosphere"
            :oracle-id="`${planetBase}/Atmosphere`"
          />
          <oracle-field-input
            class="col"
            :label="$t('oracles.fields.settlements')"
            v-model="data.settlements"
            :oracle-id="`${planetBase}/Settlements/${region || ERegion.Terminus}`"
          />
        </div>

        <oracle-field-input
          class="q-mb-sm"
          :label="$t('oracles.fields.life')"
          v-model="data.life"
          :oracle-id="`${planetBase}/Life`"
        />
      </div>

      <oracle-field-input
        v-if="data.type == EPClass.Vital"
        class="q-mb-sm"
        :label="$t('oracles.fields.diversity')"
        v-model="data.diversity"
        :oracle-id="`${planetBase}/Diversity`"
      />
      <oracle-field-input
        v-if="data.type == EPClass.Vital"
        class="q-mb-sm"
        :label="$t('oracles.fields.biomes')"
        v-model="data.biomes"
        :oracle-id="`${planetBase}/Biomes`"
      />

      <div class="row q-gutter-sm q-mb-sm" v-if="$q.screen.gt.xs">
        <oracle-field-input
          class="col"
          :label="$t('oracles.fields.observedFromSpace')"
          v-model="data.observed"
          :oracle-id="`${planetBase}/Observed_From_Space`"
        />
        <oracle-field-input
          class="col"
          :label="$t('oracles.fields.planetsideFeatures')"
          v-model="data.feature"
          :oracle-id="`${planetBase}/Feature`"
        />
      </div>
      <div v-else>
        <oracle-field-input
          class="q-mb-sm"
          :label="$t('oracles.fields.observedFromSpace')"
          v-model="data.observed"
          :oracle-id="`${planetBase}/Observed_From_Space`"
        />
        <oracle-field-input
          class="q-mb-sm"
          :label="$t('oracles.fields.planetsideFeatures')"
          v-model="data.feature"
          :oracle-id="`${planetBase}/Feature`"
        />
      </div>

      <i-input class="q-mb-sm" :label="$t('common.notes')" v-model="data.notes" autogrow />
    </q-expansion-item>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, PropType, ref, watch } from 'vue';

import { IPlanet, EPClass, ERegion } from '../models';

import { useConfig } from 'src/store/config';

import { icon } from 'src/lib/icons';
import { enumOptions } from 'src/i18n';
import * as oracle from 'src/lib/oracles';
import { generatePlanet } from 'src/lib/generators';

import Controls from './Controls.vue';
import IInput from '../Widgets/IInput.vue';
import NameInput from '../Widgets/NameInput.vue';
import OracleFieldInput from '../Widgets/OracleFieldInput.vue';

export default defineComponent({
  components: { IInput, NameInput, OracleFieldInput, Controls },
  name: 'SPlanet',
  props: {
    modelValue: {
      type: Object as PropType<IPlanet>,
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

    const config = useConfig();
    const planetClassOpts = computed(() =>
      enumOptions(
        Object.values(EPClass).filter((cls) => cls !== EPClass.Jovian && cls !== EPClass.Shattered),
        'enums.planetClass'
      )
    );
    const planetBase = computed(() => `Starforged/Oracles/Planets/${data.value.type || EPClass.Rocky}`);

    const descriptionOpts = computed((): string[] => {
      const currentDesc = oracle.description(planetBase.value);
      const others = Object.values(EPClass).map((cls) => oracle.description(`Starforged/Oracles/Planets/${cls}`));
      return Array.from(new Set([currentDesc, ...others].filter(Boolean)));
    });

    const rollDescription = (): string => oracle.description(planetBase.value);

    const rerollCard = () => {
      const next = generatePlanet(props.region);
      Object.assign(data.value, next, { notes: data.value.notes });
    };

    return {
      data,
      config,
      EPClass,
      ERegion,
      planetClassOpts,
      planetBase,
      descriptionOpts,
      rollDescription,
      icon,
      rerollCard,
    };
  },
});
</script>

<style lang="sass">
.planet-header
  background-color: var(--pip-bg-surface)
  border: 1px solid var(--pip-border)
  color: var(--pip-phosphor)
</style>
