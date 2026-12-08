<template>
  <div>
    <q-input
      v-model="filter"
      class="q-my-sm"
      :label="$t('reference.searchPlaceholder')"
      dense
      outlined
      clearable
    >
      <template v-slot:prepend>
        <q-icon name="search" />
      </template>
    </q-input>

    <q-expansion-item
      v-for="section in filteredSections"
      :key="section.id"
      class="q-mb-sm card-bg rounded-borders"
      :icon="section.icon"
      :label="section.title"
      header-class="text-subtitle1 text-weight-bold"
    >
      <q-list dense separator>
        <q-item v-for="(item, idx) in section.items" :key="idx" class="q-py-sm">
          <q-item-section>
            <q-item-label class="text-weight-bold text-primary">{{ item.title }}</q-item-label>
            <q-item-label caption class="text-grey-3">{{ item.summary }}</q-item-label>
            <q-item-label v-if="item.details" caption class="text-grey-5 q-mt-xs">{{ item.details }}</q-item-label>
          </q-item-section>
        </q-item>
      </q-list>
    </q-expansion-item>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, ref } from 'vue';
import { AppLocale, isAppLocale } from 'src/components/models';
import { getReferenceSections, IReferenceSection } from 'src/data/reference';
import { useConfig } from 'src/store/config';

export default defineComponent({
  name: 'ReferenceDictionary',
  setup() {
    const config = useConfig();
    const filter = ref('');

    const sections = computed((): IReferenceSection[] => {
      const locale: AppLocale = isAppLocale(config.data.locale) ? config.data.locale : 'en-US';
      return getReferenceSections(locale);
    });

    const filteredSections = computed((): IReferenceSection[] => {
      const q = (filter.value || '').trim().toLowerCase();
      if (!q) return sections.value;

      return sections.value
        .map((s) => ({
          ...s,
          items: s.items.filter(
            (item) =>
              item.title.toLowerCase().includes(q) ||
              item.summary.toLowerCase().includes(q) ||
              (item.details && item.details.toLowerCase().includes(q)) ||
              s.title.toLowerCase().includes(q)
          ),
        }))
        .filter((s) => s.items.length > 0);
    });

    return {
      filter,
      filteredSections,
    };
  },
});
</script>

