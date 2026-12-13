<template>
  <div>
    <div class="row items-center justify-between q-mb-sm">
      <div class="text-subtitle2 sf-header text-grey-4">
        {{ $t('sector.annotations') }} ({{ annotationsList.length }})
      </div>
      <q-btn
        outline
        dense
        no-caps
        size="sm"
        color="primary"
        icon="add_circle"
        :label="$t('sector.addAnnotation')"
        @click="addAnnotation"
      />
    </div>

    <div v-if="annotationsList.length === 0" class="text-caption text-grey-5 text-center q-py-sm">
      {{ $t('sector.noAnnotations') }}
    </div>

    <cell-annotation
      v-for="(ann, idx) in annotationsList"
      :key="ann.id"
      v-model="annotationsList[idx]"
      :initial-open="expandedIds.has(ann.id)"
      :is-first="idx === 0"
      :is-last="idx === annotationsList.length - 1"
      @move-up="campaign.reorderAnnotation(sectorID, cellID, idx, idx - 1)"
      @move-down="campaign.reorderAnnotation(sectorID, cellID, idx, idx + 1)"
      @move="campaign.moveAnnotation(ann.id, { sector: sectorID, cell: cellID }, $event)"
      @delete="campaign.removeAnnotation(sectorID, cellID, idx)"
    />
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, ref } from 'vue';
import { ICellAnnotation } from 'src/components/models';
import { useCampaign } from 'src/store/campaign';
import { NewAnnotation } from 'src/lib/sector';
import CellAnnotation from './CellAnnotation.vue';

export default defineComponent({
  name: 'Cell',
  components: { CellAnnotation },
  props: {
    sectorID: {
      type: Number,
      required: true,
    },
    cellID: {
      type: String,
      required: true,
    },
  },
  setup(props) {
    const campaign = useCampaign();
    const expandedIds = ref<Set<string>>(new Set());

    const cell = computed(() => campaign.data.sectors[props.sectorID].cells[props.cellID]);
    const annotationsList = computed((): ICellAnnotation[] => {
      return Array.isArray(cell.value?.annotations) ? cell.value.annotations : [];
    });

    const addAnnotation = () => {
      const ann = NewAnnotation();
      expandedIds.value.add(ann.id);
      campaign.addAnnotation(props.sectorID, props.cellID, ann);
    };

    return {
      campaign,
      expandedIds,
      annotationsList,
      addAnnotation,
    };
  },
});
</script>
