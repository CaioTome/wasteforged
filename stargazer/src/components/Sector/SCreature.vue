<template>
  <div>
    <q-expansion-item
      :icon="`img:${icon.creature(data.form)}`"
      header-class="creature-header rounded-borders q-mb-sm"
      :label="data.name"
      :caption="$t('enums.sectorItem.Creature')"
    >
      <controls v-if="controls" @move="$emit('move', $event)" />
      <div class="row q-col-gutter-xs q-mb-sm items-center">
        <i-input class="col-12 col-sm-4" :label="$t('common.name')" v-model="data.name" />
        <oracle-field-input
          class="col-6 col-sm"
          :label="$t('oracles.fields.scale')"
          v-model="data.scale"
          :options="scaleOpts"
          :roll-fn="rollScale"
        />
        <q-select
          class="col-6 col-sm"
          :label="$t('oracles.fields.environment')"
          v-model="data.environment"
          :options="envOpts"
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

      <div class="row q-gutter-sm q-mb-sm" v-if="$q.screen.gt.xs">
        <oracle-field-input
          class="col"
          :label="$t('oracles.fields.form')"
          v-model="data.form"
          :oracle-id="`Starforged/Oracles/Creatures/Basic_Form/${data.environment || EEnv.Land}`"
        />
        <oracle-field-input
          class="col"
          :label="$t('oracles.fields.firstLook')"
          v-model="data.firstLook"
          oracle-id="Starforged/Oracles/Creatures/First_Look"
        />
      </div>
      <div v-else>
        <oracle-field-input
          class="q-mb-sm"
          :label="$t('oracles.fields.form')"
          v-model="data.form"
          :oracle-id="`Starforged/Oracles/Creatures/Basic_Form/${data.environment || EEnv.Land}`"
        />
        <oracle-field-input
          class="q-mb-sm"
          :label="$t('oracles.fields.firstLook')"
          v-model="data.firstLook"
          oracle-id="Starforged/Oracles/Creatures/First_Look"
        />
      </div>

      <div class="row q-gutter-sm q-mb-sm" v-if="$q.screen.gt.xs">
        <oracle-field-input
          class="col"
          :label="$t('oracles.fields.observedBehaviour')"
          v-model="data.behaviour"
          oracle-id="Starforged/Oracles/Creatures/Encountered_Behavior"
        />
        <oracle-field-input
          class="col"
          :label="$t('oracles.fields.revealedAspect')"
          v-model="data.aspect"
          oracle-id="Starforged/Oracles/Creatures/Revealed_Aspect"
        />
      </div>
      <div v-else>
        <oracle-field-input
          class="q-mb-sm"
          :label="$t('oracles.fields.observedBehaviour')"
          v-model="data.behaviour"
          oracle-id="Starforged/Oracles/Creatures/Encountered_Behavior"
        />
        <oracle-field-input
          class="q-mb-sm"
          :label="$t('oracles.fields.revealedAspect')"
          v-model="data.aspect"
          oracle-id="Starforged/Oracles/Creatures/Revealed_Aspect"
        />
      </div>

      <i-input class="q-mb-sm" :label="$t('common.notes')" v-model="data.notes" autogrow />
    </q-expansion-item>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, PropType, ref, watch } from 'vue';

import { ICreature, EEnv } from '../models';

import { useConfig } from 'src/store/config';

import { icon } from 'src/lib/icons';
import { enumOptions } from 'src/i18n';
import * as oracle from 'src/lib/oracles';
import { generateCreature } from 'src/lib/generators';

import IInput from '../Widgets/IInput.vue';
import OracleFieldInput from '../Widgets/OracleFieldInput.vue';
import Controls from './Controls.vue';

export default defineComponent({
  components: { IInput, OracleFieldInput, Controls },
  name: 'SCreature',
  props: {
    modelValue: {
      type: Object as PropType<ICreature>,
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
    const envOpts = computed(() =>
      enumOptions(
        Object.values(EEnv).filter((env) => env !== EEnv.Space),
        'enums.env'
      )
    );
    const scaleOpts = computed((): string[] =>
      Array.from(new Set(oracle.options('Starforged/Oracles/Creatures/Scale')))
    );

    const rollScale = (): string => {
      return oracle.roll('Starforged/Oracles/Creatures/Scale');
    };

    const rerollCard = () => {
      const next = generateCreature();
      Object.assign(data.value, next, { notes: data.value.notes });
    };

    return {
      data,
      config,
      EEnv,
      envOpts,
      scaleOpts,
      rollScale,
      icon,
      rerollCard,
    };
  },
});
</script>

<style lang="sass">
.creature-header
  background-color: var(--pip-bg-surface)
  border: 1px solid var(--pip-border)
  color: var(--pip-phosphor)
</style>
