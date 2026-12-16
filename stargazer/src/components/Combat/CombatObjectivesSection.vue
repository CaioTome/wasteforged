<template>
  <div>
    <div class="row items-center justify-between q-mb-xs">
      <div class="text-subtitle1 text-weight-bold sf-header">{{ $t('combat.objectivesTitle') }}</div>
    </div>

    <!-- Quick Add Objective -->
    <div class="row q-gutter-xs q-mb-md items-center">
      <q-input
        v-model="newName"
        dense
        outlined
        class="col-grow"
        :label="$t('combat.newObjectivePlaceholder')"
        @keyup.enter="submitAdd"
      />
      <q-select
        v-model="newDiff"
        :options="diffOpts"
        map-options
        emit-value
        dense
        outlined
        style="min-width: 125px"
      />
      <q-btn icon="add" color="primary" text-color="dark" unelevated dense @click="submitAdd" />
    </div>

    <!-- Empty State -->
    <div
      v-if="objectives.length === 0"
      class="text-caption text-grey-5 q-pa-md text-center rounded-borders"
      style="border: 1px dashed rgba(255, 255, 255, 0.16)"
    >
      <q-icon name="mdi-target" size="sm" class="q-mb-xs" />
      <div>{{ $t('combat.noObjectives') }}</div>
    </div>

    <!-- Objectives List -->
    <div
      v-for="(obj, idx) in objectives"
      :key="idx"
      class="q-mb-sm rounded-borders asset-bg objective-wrapper"
      :class="{ 'objective-wrapper--target': idx === targetIdx }"
    >
      <div class="row items-center justify-between q-px-sm q-pt-xs">
        <div>
          <q-chip
            v-if="idx === targetIdx"
            dense
            color="primary"
            text-color="dark"
            icon="mdi-target"
            class="text-weight-bold q-ma-none"
          >
            {{ $t('combat.targetBadge') }}
          </q-chip>
          <q-btn
            v-else
            flat
            dense
            size="xs"
            color="grey-4"
            icon="mdi-target"
            :label="$t('combat.targetBadge')"
            @click="$emit('select-target', idx)"
          >
            <q-tooltip>{{ $t('combat.setTargetTip') }}</q-tooltip>
          </q-btn>
        </div>

        <div class="row items-center q-gutter-xs">
          <q-badge color="secondary" text-color="white">
            {{ $t('combat.progressBoxes', { filled: filledBoxes(obj) }) }}
          </q-badge>
          <q-btn v-if="editMode" icon="delete" flat dense size="sm" color="negative" @click="$emit('remove', idx)" />
        </div>
      </div>

      <progress-track :model-value="obj" @update:model-value="(val) => $emit('update-objective', idx, val)" />

      <div class="row q-gutter-xs q-px-sm q-pb-sm justify-end items-center">
        <q-btn
          size="sm"
          color="warning"
          outline
          no-caps
          icon="mdi-sword"
          :label="$t('combat.decisiveAction')"
          @click="$emit('decisive-action', idx)"
        >
          <q-icon v-if="!inControl" name="mdi-alert" color="negative" size="xs" class="q-ml-xs" />
          <q-tooltip>
            {{ $t('combat.decisiveActionTip') }}
            <span v-if="!inControl"> — {{ $t('combat.badSpotDecisiveWarn') }}</span>
          </q-tooltip>
        </q-btn>

        <q-btn
          size="sm"
          color="negative"
          flat
          no-caps
          icon="mdi-flag-variant"
          :label="$t('combat.faceDefeat')"
          @click="$emit('face-defeat', idx)"
        >
          <q-tooltip>{{ $t('combat.faceDefeatTip') }}</q-tooltip>
        </q-btn>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, PropType, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { IProgressTrack } from 'src/components/models';
import ProgressTrack from 'src/components/Tracks/ProgressTrack.vue';

export default defineComponent({
  name: 'CombatObjectivesSection',
  components: { ProgressTrack },
  props: {
    objectives: { type: Array as PropType<IProgressTrack[]>, required: true },
    targetIdx: { type: Number, default: 0 },
    inControl: { type: Boolean, required: true },
    editMode: { type: Boolean, default: false },
  },
  emits: {
    add: (name: string, difficulty: number) => typeof name === 'string' && typeof difficulty === 'number',
    remove: (idx: number) => typeof idx === 'number',
    'select-target': (idx: number) => typeof idx === 'number',
    'update-objective': (idx: number, val: IProgressTrack) => typeof idx === 'number' && Boolean(val),
    'decisive-action': (idx: number) => typeof idx === 'number',
    'face-defeat': (idx: number) => typeof idx === 'number',
  },
  setup(_, { emit }) {
    const { t } = useI18n();
    const newName = ref('');
    const newDiff = ref(2);

    const diffOpts = computed(() => [
      { label: t('tracks.difficulty.1'), value: 1 },
      { label: t('tracks.difficulty.2'), value: 2 },
      { label: t('tracks.difficulty.3'), value: 3 },
      { label: t('tracks.difficulty.4'), value: 4 },
      { label: t('tracks.difficulty.5'), value: 5 },
    ]);

    const submitAdd = (): void => {
      emit('add', newName.value, newDiff.value);
      newName.value = '';
    };

    const filledBoxes = (obj: IProgressTrack): number => obj.boxes.filter((b) => b === 4).length;

    return {
      newName,
      newDiff,
      diffOpts,
      submitAdd,
      filledBoxes,
    };
  },
});
</script>

<style lang="scss" scoped>
.objective-wrapper {
  border: 1px solid rgba(255, 255, 255, 0.12);

  &--target {
    border: 2px solid var(--pip-phosphor, #18ff62);
  }
}
</style>

