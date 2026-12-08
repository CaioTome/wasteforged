<template>
  <div>
    <q-expansion-item
      :icon="`img:${icon.vault()}`"
      header-class="vault-header sf-header rounded-borders q-mb-sm"
      :label="data.name"
      :caption="$t('enums.sectorItem.Vault')"
    >
      <controls v-if="controls" @move="$emit('move', $event)" />
      <div class="row q-col-gutter-xs q-mb-sm items-center">
        <i-input class="col-12 col-sm" :label="$t('common.name')" v-model="data.name" />
        <q-select
          class="col-grow col-sm-auto"
          :label="$t('common.type')"
          v-model="data.location"
          :options="locOpts"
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
          :label="$t('oracles.fields.scale')"
          v-model="data.scale"
          oracle-id="Starforged/Oracles/Vaults/Scale"
        />
        <oracle-field-input
          class="col"
          :label="$t('oracles.fields.form')"
          v-model="data.form"
          oracle-id="Starforged/Oracles/Vaults/Form"
        />
        <oracle-field-input
          class="col"
          :label="$t('oracles.fields.shape')"
          v-model="data.shape"
          oracle-id="Starforged/Oracles/Vaults/Shape"
        />
      </div>
      <div v-else>
        <oracle-field-input
          class="q-mb-sm"
          :label="$t('oracles.fields.scale')"
          v-model="data.scale"
          oracle-id="Starforged/Oracles/Vaults/Scale"
        />
        <oracle-field-input
          class="q-mb-sm"
          :label="$t('oracles.fields.form')"
          v-model="data.form"
          oracle-id="Starforged/Oracles/Vaults/Form"
        />
        <oracle-field-input
          class="q-mb-sm"
          :label="$t('oracles.fields.shape')"
          v-model="data.shape"
          oracle-id="Starforged/Oracles/Vaults/Shape"
        />
      </div>

      <div class="row q-gutter-sm q-mb-sm">
        <oracle-field-input
          class="col"
          :label="$t('oracles.fields.material')"
          v-model="data.material"
          oracle-id="Starforged/Oracles/Vaults/Material"
        />
        <oracle-field-input
          class="col"
          :label="$t('oracles.fields.purpose')"
          v-model="data.purpose"
          oracle-id="Starforged/Oracles/Vaults/Sanctum/Purpose"
        />
      </div>

      <div class="row q-gutter-sm q-mb-sm">
        <oracle-field-input
          class="col"
          :label="$t('oracles.fields.outerFirstLook')"
          v-model="data.outerFirstLook"
          oracle-id="Starforged/Oracles/Vaults/Outer_First_Look"
        />
        <oracle-field-input
          class="col"
          :label="$t('oracles.fields.innerFirstLook')"
          v-model="data.innerFirstLook"
          oracle-id="Starforged/Oracles/Vaults/Interior/First_Look"
        />
      </div>

      <i-input class="q-mb-sm" :label="$t('common.notes')" v-model="data.notes" autogrow />
    </q-expansion-item>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, ref, PropType, watch } from 'vue';

import { IVault, ESLocation } from '../models';

import { useConfig } from 'src/store/config';

import { icon } from 'src/lib/icons';
import { enumOptions } from 'src/i18n';
import { generateVault } from 'src/lib/generators';

import Controls from './Controls.vue';
import IInput from '../Widgets/IInput.vue';
import OracleFieldInput from '../Widgets/OracleFieldInput.vue';

export default defineComponent({
  components: { IInput, OracleFieldInput, Controls },
  name: 'SVault',
  props: {
    modelValue: {
      type: Object as PropType<IVault>,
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

    const rerollCard = () => {
      const next = generateVault();
      Object.assign(data.value, next, { notes: data.value.notes });
    };

    return {
      data,
      config,
      ESLocation,
      locOpts,
      icon,
      rerollCard,
    };
  },
});
</script>

<style lang="sass">
.vault-header
  background-color: var(--pip-bg-surface)
  border: 1px solid var(--pip-border)
  color: var(--pip-phosphor)
</style>
