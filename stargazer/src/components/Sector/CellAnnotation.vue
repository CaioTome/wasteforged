<template>
  <q-card class="card-bg q-mb-sm cell-annotation-card" flat bordered>
    <q-card-section
      class="row items-center justify-between bg-secondary q-py-xs q-px-sm cursor-pointer cell-annotation-header"
      @click="expanded = !expanded"
    >
      <div class="row items-center q-gutter-xs col" style="min-width: 0">
        <q-icon :name="expanded ? 'expand_less' : 'expand_more'" size="xs" />
        <img
          :src="iconUrl"
          alt=""
          class="pip-icon"
          style="width: 20px; height: 20px; object-fit: contain; flex-shrink: 0"
        />
        <span class="text-subtitle1 sf-header ellipsis">
          {{ data.title || $t('sector.unnamedAnnotation') }}
        </span>
      </div>
      <div class="row items-center q-gutter-xs col-shrink" @click.stop>
        <q-btn
          v-if="showReorder"
          flat
          dense
          size="sm"
          icon="arrow_upward"
          :disable="isFirst"
          :aria-label="$t('sector.moveUp')"
          @click="$emit('move-up')"
        >
          <q-tooltip>{{ $t('sector.moveUp') }}</q-tooltip>
        </q-btn>
        <q-btn
          v-if="showReorder"
          flat
          dense
          size="sm"
          icon="arrow_downward"
          :disable="isLast"
          :aria-label="$t('sector.moveDown')"
          @click="$emit('move-down')"
        >
          <q-tooltip>{{ $t('sector.moveDown') }}</q-tooltip>
        </q-btn>
        <q-btn
          flat
          dense
          size="sm"
          icon="mdi-transfer-right"
          :aria-label="$t('sector.moveAnnotation')"
          @click="showMoveDialog = true"
        >
          <q-tooltip>{{ $t('sector.moveAnnotation') }}</q-tooltip>
        </q-btn>
        <q-btn
          v-if="config.data.edit"
          flat
          dense
          size="sm"
          icon="delete"
          :aria-label="$t('common.delete')"
          @click="$emit('delete')"
        />
      </div>
    </q-card-section>

    <q-slide-transition>
      <q-card-section v-show="expanded" class="q-pa-sm q-gutter-y-sm cell-annotation-body">
        <div class="row items-center q-gutter-xs no-wrap">
          <q-btn
            outline
            dense
            color="primary"
            class="col-shrink"
            :aria-label="$t('sector.chooseAnnotationIcon')"
            @click="showIconPicker = true"
          >
            <img
              :src="iconUrl"
              alt=""
              class="pip-icon"
              style="width: 22px; height: 22px; object-fit: contain"
            />
            <q-tooltip>{{ $t('sector.chooseAnnotationIcon') }}</q-tooltip>
          </q-btn>
          <i-input
            class="col"
            :label="$t('sector.annotationTitle')"
            v-model="data.title"
          />
        </div>

        <i-input
          :label="$t('sector.annotationText')"
          v-model="data.text"
          autogrow
        />
      </q-card-section>
    </q-slide-transition>
  </q-card>

  <f-o-4-marker-picker
    v-model="showIconPicker"
    :marker-id="data.icon || ''"
    :discovered="true"
    :show-status-toggle="false"
    @update:marker-id="onSelectIcon"
  />

  <q-dialog v-model="showMoveDialog">
    <q-card class="card-bg" style="width: 420px; max-width: 94vw">
      <q-card-section class="row items-center justify-between bg-secondary q-py-xs q-px-sm">
        <div class="text-h6 sf-header">{{ $t('sector.moveAnnotation') }}</div>
        <q-btn flat dense icon="close" @click="showMoveDialog = false" />
      </q-card-section>
      <q-card-section class="q-pa-sm">
        <location-select icon="mdi-transfer-right" @selected="onMoveSelected" />
      </q-card-section>
    </q-card>
  </q-dialog>
</template>

<script lang="ts">
import { computed, defineComponent, PropType, ref, watch } from 'vue';
import { ICellAnnotation } from 'src/components/models';
import { useConfig } from 'src/store/config';
import { resolveAnnotationIconUrl } from 'src/lib/sector';

import IInput from 'src/components/Widgets/IInput.vue';
import LocationSelect from 'src/components/Widgets/LocationSelect.vue';
import FO4MarkerPicker from 'src/components/Sector/FO4MarkerPicker.vue';

export default defineComponent({
  name: 'CellAnnotation',
  components: { IInput, LocationSelect, FO4MarkerPicker },
  props: {
    modelValue: {
      type: Object as PropType<ICellAnnotation>,
      required: true,
    },
    initialOpen: {
      type: Boolean,
      default: false,
    },
    showReorder: {
      type: Boolean,
      default: true,
    },
    isFirst: {
      type: Boolean,
      default: false,
    },
    isLast: {
      type: Boolean,
      default: false,
    },
  },
  emits: ['update:modelValue', 'delete', 'move-up', 'move-down', 'move'],
  setup(props, { emit }) {
    const config = useConfig();
    const expanded = ref(props.initialOpen);
    const showIconPicker = ref(false);
    const showMoveDialog = ref(false);
    const data = ref(props.modelValue);

    watch(
      () => props.modelValue,
      (val) => {
        data.value = val;
      },
      { deep: true }
    );

    watch(
      () => data.value,
      (val) => {
        emit('update:modelValue', val);
      },
      { deep: true }
    );

    const iconUrl = computed(() => resolveAnnotationIconUrl(data.value.icon, true));

    const onSelectIcon = (id: string) => {
      data.value.icon = id || undefined;
    };

    const onMoveSelected = (target: { sector: number; cell: string }) => {
      if (!target?.cell || target.cell === '__no-data__') return;
      emit('move', target);
      showMoveDialog.value = false;
    };

    return {
      config,
      expanded,
      showIconPicker,
      showMoveDialog,
      data,
      iconUrl,
      onSelectIcon,
      onMoveSelected,
    };
  },
});
</script>
