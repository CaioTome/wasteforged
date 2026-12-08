<template>
  <div>
    <q-expansion-item
      :icon="`img:${icon.derelict()}`"
      header-class="derelict-header sf-header rounded-borders q-mb-sm"
      :label="data.name"
      :caption="$t('enums.sectorItem.Derelict')"
    >
      <controls v-if="controls" @move="$emit('move', $event)" />
      <div class="row q-col-gutter-xs q-mb-sm items-center">
        <i-input class="col-12 col-sm-4" :label="$t('common.name')" v-model="data.name" />
        <q-select
          class="col-6 col-sm"
          :label="$t('common.location')"
          v-model="data.location"
          :options="locOpts"
          map-options
          emit-value
          outlined
          dense
        />
        <q-select
          class="col-6 col-sm"
          :label="$t('common.type')"
          v-model="data.type"
          :options="typeOpts"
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

      <div class="row q-gutter-sm q-mb-sm">
        <oracle-field-input
          class="col"
          :label="$t('oracles.fields.condition')"
          v-model="data.condition"
          oracle-id="Starforged/Oracles/Derelicts/Condition"
        />
        <oracle-field-input
          class="col"
          :label="$t('oracles.fields.outerFirstLook')"
          v-model="data.outerFirstLook"
          oracle-id="Starforged/Oracles/Derelicts/Outer_First_Look"
        />
      </div>

      <div class="row q-gutter-sm q-mb-sm items-center">
        <oracle-field-input
          class="col"
          :label="$t('oracles.fields.innerFirstLook')"
          v-model="data.innerFirstLook"
          oracle-id="Starforged/Oracles/Derelicts/Inner_First_Look"
        />
        <div class="col row no-wrap items-center q-gutter-xs">
          <q-select
            class="col"
            :label="$t('oracles.fields.currentZone')"
            v-model="data.currentZone"
            :options="zoneOpts"
            map-options
            emit-value
            outlined
            dense
          />
          <q-btn flat dense icon="mdi-dice-6" @click="rerollZone">
            <q-tooltip>{{ $t('oracles.fields.rollOracleTip') }}</q-tooltip>
          </q-btn>
        </div>
      </div>

      <div class="row q-gutter-sm q-mb-sm">
        <oracle-field-input
          class="col"
          :label="$t('oracles.fields.area')"
          v-model="data.explore.area"
          :oracle-id="`${zoneCat}/Area`"
        />
        <oracle-field-input
          class="col"
          :label="$t('oracles.fields.feature')"
          v-model="data.explore.feature"
          :oracle-id="`${zoneCat}/Feature`"
        />
      </div>

      <div class="row q-gutter-sm q-mb-sm">
        <oracle-field-input
          class="col"
          :label="$t('oracles.fields.peril')"
          v-model="data.explore.peril"
          :oracle-id="`${zoneCat}/Peril`"
        />
        <oracle-field-input
          class="col"
          :label="$t('oracles.fields.opportunity')"
          v-model="data.explore.opportunity"
          :oracle-id="`${zoneCat}/Opportunity`"
        />
      </div>

      <i-input class="q-mb-sm" :label="$t('common.notes')" v-model="data.notes" autogrow />
    </q-expansion-item>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, PropType, ref, watch } from 'vue';

import { IDerelict, ESLocation, EDerelictType, EDerelictZone } from '../models';

import { useConfig } from 'src/store/config';

import { icon } from 'src/lib/icons';
import { enumOptions } from 'src/i18n';
import * as oracle from 'src/lib/oracles';
import { generateDerelict } from 'src/lib/generators';

import Controls from './Controls.vue';
import IInput from '../Widgets/IInput.vue';
import OracleFieldInput from '../Widgets/OracleFieldInput.vue';

export default defineComponent({
  components: { IInput, OracleFieldInput, Controls },
  name: 'SDerelict',
  props: {
    modelValue: {
      type: Object as PropType<IDerelict>,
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
    const locOpts = computed(() => enumOptions(Object.values(ESLocation), 'enums.location'));
    const typeOpts = computed(() => enumOptions(Object.values(EDerelictType), 'enums.derelictType'));
    const zoneOpts = computed(() => enumOptions(Object.values(EDerelictZone), 'enums.derelictZone'));
    const zoneCat = computed(() => `Starforged/Oracles/Derelicts/${data.value.currentZone || EDerelictZone.Access}`);

    const rerollZone = () => {
      const zRoll = oracle.rollDetailed(`Starforged/Oracles/Derelicts/Zones/${data.value.type || EDerelictType.Starship}`);
      const tail = zRoll.linkTarget.split('/').pop() as EDerelictZone;
      if (Object.values(EDerelictZone).includes(tail)) {
        data.value.currentZone = tail;
      }
      const nextZoneCat = `Starforged/Oracles/Derelicts/${data.value.currentZone}`;
      data.value.explore.area = oracle.roll(`${nextZoneCat}/Area`);
      data.value.explore.feature = oracle.roll(`${nextZoneCat}/Feature`);
      data.value.explore.peril = oracle.roll(`${nextZoneCat}/Peril`);
      data.value.explore.opportunity = oracle.roll(`${nextZoneCat}/Opportunity`);
    };

    const rerollCard = () => {
      const next = generateDerelict();
      Object.assign(data.value, next, { notes: data.value.notes });
    };

    return {
      data,
      config,
      ESLocation,
      EDerelictType,
      locOpts,
      typeOpts,
      zoneOpts,
      zoneCat,
      icon,
      rerollZone,
      rerollCard,
    };
  },
});
</script>

<style lang="sass">
.derelict-header
  background-color: var(--pip-bg-surface)
  border: 1px solid var(--pip-border)
  color: var(--pip-phosphor)
</style>
