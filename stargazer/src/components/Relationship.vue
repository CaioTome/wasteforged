<template>
  <q-card class="card-bg q-mb-md" flat bordered>
    <q-card-section
      class="row items-center justify-between bg-secondary q-py-xs q-px-sm cursor-pointer"
      @click="expanded = !expanded"
    >
      <div class="row items-center q-gutter-xs col">
        <q-icon :name="expanded ? 'expand_less' : 'expand_more'" size="xs" />
        <span class="text-h6 sf-header ellipsis">{{ data.name || $t('relationships.unnamed') }}</span>
        <q-badge v-if="data.bond" color="primary" text-color="dark" :label="$t('relationships.bond')" />
        <q-badge
          v-if="data.specialist"
          :style="{ backgroundColor: 'var(--wf-hazard-color)', color: 'var(--pip-bg-deep)' }"
          :label="$t('relationships.specialist')"
        />
      </div>
      <div class="row items-center q-gutter-xs col-shrink">
        <q-btn v-if="config.data.edit" flat dense icon="delete" @click.stop="$emit('delete')" />
      </div>
    </q-card-section>

    <q-slide-transition>
      <q-card-section v-show="expanded" class="q-pa-sm q-gutter-y-sm">
      <div class="row items-center q-gutter-md">
        <q-checkbox dense v-model="data.bond" :label="$t('relationships.bond')">
          <q-tooltip>{{ $t('relationships.bondTip') }}</q-tooltip>
        </q-checkbox>
        <q-checkbox dense v-model="data.specialist" :label="$t('relationships.specialist')">
          <q-tooltip>{{ $t('relationships.specialistTip') }}</q-tooltip>
        </q-checkbox>
      </div>

      <div class="row q-col-gutter-sm">
        <div class="col-12 col-sm-6">
          <name-input kind="character" :label="$t('common.name')" v-model="data.name" />
        </div>
        <div class="col-12 col-sm-6">
          <i-input :label="$t('common.location')" v-model="data.location" />
        </div>
      </div>

      <div class="row q-col-gutter-sm">
        <div class="col-12 col-sm-6">
          <i-input :label="$t('relationships.role1')" v-model="data.role" />
        </div>
        <div class="col-12 col-sm-6">
          <i-input
            :label="$t('relationships.role2')"
            v-model="data.role2"
            :class="{ 'role2-highlight': data.bond }"
          />
        </div>
      </div>

      <div>
        <div v-if="data.bond" class="text-caption text-positive q-mb-xs">
          {{ $t('relationships.bondedHint') }}
        </div>
        <progress-track :show-name="false" v-model="data.track" />
      </div>

      <i-input :label="$t('common.notes')" v-model="data.notes" autogrow />
      </q-card-section>
    </q-slide-transition>
  </q-card>
</template>

<script lang="ts">
import { defineComponent, PropType, ref, watch } from 'vue';

import { IRelationship } from 'src/components/models';
import { useConfig } from 'src/store/config';

import IInput from 'src/components/Widgets/IInput.vue';
import NameInput from 'src/components/Widgets/NameInput.vue';
import ProgressTrack from 'src/components/Tracks/ProgressTrack.vue';

export default defineComponent({
  name: 'Relationship',
  components: { IInput, NameInput, ProgressTrack },
  props: {
    modelValue: {
      type: Object as PropType<IRelationship>,
      required: true,
    },
    initialOpen: {
      type: Boolean,
      default: false,
    },
  },
  emits: ['update:modelValue', 'delete'],
  setup(props, { emit }) {
    const config = useConfig();
    const expanded = ref(props.initialOpen);
    const data = ref(props.modelValue);

    watch(
      () => props.modelValue,
      () => {
        data.value = props.modelValue;
      },
      { deep: true }
    );

    watch(
      () => data.value,
      () => {
        if (data.value.track && data.value.track.name !== data.value.name) {
          data.value.track.name = data.value.name;
        }
        emit('update:modelValue', data.value);
      },
      { deep: true }
    );

    return {
      config,
      expanded,
      data,
    };
  },
});
</script>

<style lang="scss" scoped>
.role2-highlight {
  border-left: 2px solid var(--q-positive);
  padding-left: 4px;
}
</style>
