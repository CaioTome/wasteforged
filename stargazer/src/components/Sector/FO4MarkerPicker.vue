<template>
  <q-dialog v-model="open" :maximized="$q.screen.lt.sm || $q.platform.is.mobile">
    <q-card class="card-bg fo4-marker-picker-card">
      <q-card-section class="row items-center justify-between bg-secondary q-py-sm">
        <div class="text-h6 sf-header">{{ $t('sector.chooseMarker') }}</div>
        <q-btn flat dense icon="close" @click="open = false" />
      </q-card-section>

      <q-card-section class="q-pa-sm q-gutter-y-sm">
        <div class="row q-gutter-xs items-center">
          <q-input
            v-model="search"
            class="col"
            dense
            outlined
            clearable
            :placeholder="$t('sector.searchMarker')"
          >
            <template v-slot:prepend>
              <q-icon name="search" />
            </template>
          </q-input>
          <q-btn-toggle
            v-if="showStatusToggle"
            v-model="discoveredLocal"
            dense
            no-caps
            unelevated
            toggle-color="primary"
            toggle-text-color="dark"
            :options="[
              { label: $t('sector.markerDiscovered'), value: true },
              { label: $t('sector.markerRumor'), value: false },
            ]"
          />
        </div>

        <div class="row q-gutter-xs">
          <q-chip
            v-for="cat in categoryOpts"
            :key="cat.value"
            clickable
            dense
            square
            :outline="activeCategory !== cat.value"
            :color="activeCategory === cat.value ? 'primary' : 'grey-7'"
            :text-color="activeCategory === cat.value ? 'dark' : 'primary'"
            @click="activeCategory = cat.value"
          >
            {{ cat.label }}
          </q-chip>
        </div>

        <div class="fo4-marker-grid">
          <button
            type="button"
            class="fo4-marker-tile"
            :class="{ active: !markerId }"
            @click="selectMarker('')"
          >
            <img
              :src="defaultIconUrl"
              :alt="$t('sector.markerDefault')"
              class="pip-icon fo4-marker-img"
            />
            <span class="fo4-marker-label">{{ $t('sector.markerDefault') }}</span>
          </button>

          <button
            v-for="m in filteredMarkers"
            :key="m.id"
            type="button"
            class="fo4-marker-tile"
            :class="{ active: markerId === m.id }"
            @click="selectMarker(m.id)"
          >
            <img
              :src="discoveredLocal ? m.discovered : m.undiscovered"
              :alt="markerLabel(m)"
              class="pip-icon fo4-marker-img"
            />
            <span class="fo4-marker-label">{{ markerLabel(m) }}</span>
          </button>
        </div>
      </q-card-section>
    </q-card>
  </q-dialog>
</template>

<script lang="ts">
import { computed, defineComponent, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { FO4_MAP_MARKERS, FO4MarkerCategory, getFo4MarkerUrl, IFO4MapMarker } from 'src/lib/fo4Icons';

type CategoryFilter = 'all' | FO4MarkerCategory;

export default defineComponent({
  name: 'FO4MarkerPicker',
  props: {
    modelValue: {
      type: Boolean,
      required: true,
    },
    markerId: {
      type: String,
      default: '',
    },
    discovered: {
      type: Boolean,
      default: true,
    },
    showStatusToggle: {
      type: Boolean,
      default: true,
    },
  },
  emits: ['update:modelValue', 'update:markerId', 'update:discovered'],
  setup(props, { emit }) {
    const { locale, t } = useI18n();
    const search = ref('');
    const activeCategory = ref<CategoryFilter>('all');
    const discoveredLocal = ref(props.discovered);

    watch(
      () => props.discovered,
      (val) => {
        discoveredLocal.value = val;
      }
    );

    watch(discoveredLocal, (val) => {
      emit('update:discovered', val);
    });

    const open = computed({
      get: () => props.modelValue,
      set: (val: boolean) => emit('update:modelValue', val),
    });

    const categoryOpts = computed((): Array<{ value: CategoryFilter; label: string }> => [
      { value: 'all', label: t('sector.markerCategories.all') },
      { value: 'vaults', label: t('sector.markerCategories.vaults') },
      { value: 'settlements', label: t('sector.markerCategories.settlements') },
      { value: 'factions', label: t('sector.markerCategories.factions') },
      { value: 'urban', label: t('sector.markerCategories.urban') },
      { value: 'industry', label: t('sector.markerCategories.industry') },
      { value: 'nature', label: t('sector.markerCategories.nature') },
      { value: 'special', label: t('sector.markerCategories.special') },
    ]);

    const markerLabel = (m: IFO4MapMarker): string => {
      return locale.value === 'pt-BR' ? m.labelPt : m.labelEn;
    };

    const filteredMarkers = computed(() => {
      const q = (search.value || '').trim().toLowerCase();
      return FO4_MAP_MARKERS.filter((m) => {
        if (m.id === 'player') return false;
        if (activeCategory.value !== 'all' && m.category !== activeCategory.value) return false;
        if (!q) return true;
        return (
          m.labelPt.toLowerCase().includes(q) ||
          m.labelEn.toLowerCase().includes(q) ||
          m.id.toLowerCase().includes(q)
        );
      });
    });

    const selectMarker = (id: string) => {
      emit('update:markerId', id);
      emit('update:discovered', discoveredLocal.value);
      open.value = false;
    };

    const defaultIconUrl = computed(() => getFo4MarkerUrl('waypoint', discoveredLocal.value) || '');

    return {
      open,
      search,
      activeCategory,
      discoveredLocal,
      defaultIconUrl,
      categoryOpts,
      filteredMarkers,
      markerLabel,
      selectMarker,
    };
  },
});
</script>

<style lang="scss" scoped>
.fo4-marker-picker-card {
  width: 640px;
  max-width: 96vw;
}

.fo4-marker-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(108px, 1fr));
  gap: 8px;
  max-height: 56vh;
  overflow-y: auto;
  padding: 4px 2px;
}

.fo4-marker-tile {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 8px 6px;
  background: var(--pip-bg-deep);
  border: 1px solid var(--pip-border);
  color: var(--pip-phosphor);
  cursor: pointer;
  text-align: center;
  transition: border-color 0.15s ease, background-color 0.15s ease;

  &:hover,
  &.active {
    border-color: var(--pip-phosphor);
    background: rgba(24, 255, 98, 0.12);
    box-shadow: 0 0 8px var(--pip-glow);
  }
}

.fo4-marker-img {
  width: 32px;
  height: 32px;
  object-fit: contain;
}

.fo4-marker-label {
  font-size: 11px;
  line-height: 1.2;
  word-break: break-word;
}
</style>
