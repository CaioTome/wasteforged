<template>
  <div class="card-bg q-pa-xs">
    <div class="row justify-between q-ma-xs items-center">
      <div class="col-grow text-bold">{{ $t('oracles.fields.addCustomOracle') }}</div>
      <q-btn class="col-shrink" icon="add_circle" flat dense @click="$emit('new')" />
    </div>
    <o-input
      v-for="o of sortedOracleData"
      :key="o.$id"
      :label="o.Name"
      :model-value="results[o.$id] || ''"
      @update:model-value="(val) => (results[o.$id] = String(val ?? ''))"
      custom
      @edit="$emit('edit', o.$id)"
      @roll="roll(o.$id)"
    />
    <o-btns clear @clear="clear" />
  </div>
</template>

<script lang="ts">
import { defineComponent, ref, computed } from 'vue';

import { useOracles } from 'src/store/oracles';

import { rollCustom } from 'src/lib/oracles';

import OInput from './OInput.vue';
import OBtns from './OBtns.vue';

export default defineComponent({
  name: 'OCustom',
  emits: ['edit', 'new'],
  setup() {
    const oracles = useOracles();
    const results = ref<Record<string, string>>({});
    const roll = (id: string) => {
      results.value[id] = rollCustom(id);
    };
    const clear = () => {
      results.value = {};
    };
    const sortedOracleData = computed(() => {
      return [...oracles.data].sort((a, b) => a.Name.localeCompare(b.Name));
    });

    return {
      sortedOracleData,
      results,
      roll,
      clear,
    };
  },
  components: { OInput, OBtns },
});
</script>
