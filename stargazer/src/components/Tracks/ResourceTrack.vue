<template>
  <div class="row q-gutter-xs items-center no-wrap" style="max-width: 100%">
    <q-btn class="col-shrink c-btn" v-if="variable" icon="mdi-numeric-negative-1" @click="decrement" dense />
    <q-btn-toggle
      class="col-grow resource-track-toggle"
      spread
      unelevated
      dense
      :options="opts"
      :model-value="data.value"
      @update:model-value="onSelectValue"
    />
    <q-btn class="col-shrink c-btn" v-if="variable" icon="mdi-numeric-positive-1" @click="increment" dense />
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType, ref, watch, computed } from 'vue';
import { IMomentum, ITrack } from 'src/components/models';

interface ITrackOpt {
  label: string | number;
  value: number;
  disable?: boolean;
}

export default defineComponent({
  name: 'ResourceTrack',
  props: {
    modelValue: {
      type: Object as PropType<ITrack | IMomentum>,
      required: true,
    },
    reverse: {
      type: Boolean,
    },
    variable: {
      type: Boolean,
    },
    blockedRight: {
      type: Number,
      default: 0,
    },
  },
  emits: ['update:modelValue'],
  setup(props, ctx) {
    const data = ref(props.modelValue);
    watch(
      () => props.modelValue,
      () => (data.value = props.modelValue),
      { deep: true }
    );

    const effectiveMax = computed(() => Math.max(data.value.min, data.value.max - (props.blockedRight || 0)));

    watch(
      () => props.blockedRight,
      () => {
        if (data.value.value > effectiveMax.value) {
          data.value.value = effectiveMax.value;
          ctx.emit('update:modelValue', data.value);
        }
      },
      { immediate: true }
    );

    const onSelectValue = (val: number) => {
      const clamped = Math.min(val, effectiveMax.value);
      data.value.value = clamped;
      ctx.emit('update:modelValue', data.value);
    };

    const opts = computed((): ITrackOpt[] => {
      const out: ITrackOpt[] = [];
      const blocked = props.blockedRight || 0;
      for (let i = data.value.min; i <= data.value.max; i++) {
        const isBlocked = blocked > 0 && i > data.value.max - blocked;
        const o: ITrackOpt = {
          label: isBlocked ? '✕' : i,
          value: i,
          disable: isBlocked,
        };
        if (props.reverse) {
          out.push(o);
        } else {
          out.unshift(o);
        }
      }
      return out;
    });

    const decrement = () => {
      data.value.max = Math.max(data.value.min + 1, data.value.max - 1);
      data.value.value = Math.min(data.value.value, data.value.max);
      ctx.emit('update:modelValue', data.value);
    };

    const increment = () => {
      data.value.max++;
      ctx.emit('update:modelValue', data.value);
    };

    return {
      data,
      opts,
      increment,
      decrement,
      onSelectValue,
    };
  },
});
</script>

<style lang="scss" scoped>
.c-btn {
  clip-path: polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%);
  background-color: $primary;
}

.resource-track-toggle {
  max-width: 100%;
  min-width: 0;
  overflow-x: auto;

  :deep(.q-btn.disabled) {
    color: var(--wf-hazard-color, #8bc34a) !important;
    background: rgba(216, 67, 21, 0.18) !important;
    border: 1px dashed rgba(216, 67, 21, 0.75);
    opacity: 0.9 !important;
    font-weight: 700;
  }

  @media (max-width: 599px) {
    :deep(.q-btn) {
      min-width: 0;
      padding: 2px 3px;
      font-size: 0.72rem;
    }
  }
}
</style>
