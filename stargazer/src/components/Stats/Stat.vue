<template>
  <div class="stat-wrapper">
    <div v-if="progressionMode" class="row justify-center q-mb-xs">
      <button
        type="button"
        class="stat-mark-dot"
        :class="{ 'is-marked': marked }"
        :aria-pressed="marked"
        :title="$t('stats.markForImprovement')"
        @click="$emit('update:marked', !marked)"
      />
    </div>
    <div class="row no-wrap items-stretch q-gutter-xs">
      <q-input
        class="col"
        type="number"
        :min="0"
        :max="progressionMode ? undefined : 4"
        v-model.number="data"
        :label="label"
        @update:modelValue="updateValue"
        outlined
        :input-style="{ color: 'var(--pip-phosphor)', fontSize: $q.screen.lt.sm ? '1.4em' : '2em' }"
      />
      <q-input
        v-if="progressionMode"
        class="stat-units-input"
        type="number"
        :min="0"
        :max="9"
        :model-value="units"
        @update:modelValue="updateUnits"
        outlined
        dense
        :input-style="{ color: 'var(--pip-phosphor)', fontSize: '1.1em', textAlign: 'center' }"
        :aria-label="`${label} ${$t('stats.units')}`"
      />
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, ref, watch } from 'vue';
export default defineComponent({
  name: 'Stat',
  props: {
    modelValue: {
      type: Number,
      required: true,
    },
    label: {
      type: String,
      required: true,
    },
    progressionMode: {
      type: Boolean,
      default: false,
    },
    units: {
      type: Number,
      default: 0,
    },
    marked: {
      type: Boolean,
      default: false,
    },
  },
  emits: ['update:modelValue', 'update:units', 'update:marked'],
  setup(props, ctx) {
    const data = ref(+props.modelValue);
    watch(
      () => props.modelValue,
      () => (data.value = +props.modelValue)
    );

    const updateValue = () => ctx.emit('update:modelValue', Number(data.value) || 0);
    const updateUnits = (val: string | number | null) => {
      const n = Math.max(0, Math.min(9, Math.floor(Number(val) || 0)));
      ctx.emit('update:units', n);
    };

    return {
      updateValue,
      updateUnits,
      data,
    };
  },
});
</script>

<style lang="scss" scoped>
.stat-mark-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: 1.5px solid var(--pip-phosphor);
  background: transparent;
  padding: 0;
  cursor: pointer;
  opacity: 0.55;
  transition: opacity 0.15s ease, background-color 0.15s ease, box-shadow 0.15s ease;

  &:hover {
    opacity: 0.9;
  }

  &.is-marked {
    opacity: 1;
    background: var(--pip-phosphor);
    box-shadow: 0 0 6px var(--pip-phosphor);
  }
}

.stat-units-input {
  width: 44px;
  flex: 0 0 44px;
}
</style>
