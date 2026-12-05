<template>
  <div class="q-gutter-y-xs">
    <q-input
      dense
      outlined
      clearable
      v-model="filter"
      placeholder="Filtrar tabelas de Wasteforged..."
      class="q-mb-xs"
    >
      <template v-slot:prepend><q-icon name="search" /></template>
    </q-input>

    <q-expansion-item
      v-for="file in filteredFiles"
      :key="file.path"
      dense
      :label="file.title"
      :caption="`${file.origem} · ${file.subtables.length} tabela(s)`"
      header-class="text-subtitle2"
    >
      <div class="q-pa-xs q-gutter-y-xs">
        <div
          v-for="st in file.subtables"
          :key="`${file.path}#${st.slug}`"
          class="row items-center justify-between q-pa-xs rounded-borders bg-dark"
        >
          <div class="col text-caption">
            <b>{{ st.title }}</b> <span class="text-grey-5">({{ st.dice }})</span>
          </div>
          <div class="row items-center q-gutter-xs">
            <q-btn flat dense round size="xs" icon="mdi-dice-6" color="primary" @click="rollSubtable(file.path, st.slug)" />
            <q-btn
              v-if="lastResults[`${file.path}#${st.slug}`]"
              flat
              dense
              round
              size="xs"
              icon="save"
              @click="saveSubtable(file.path, st.slug, st.title)"
            />
          </div>
          <div v-if="lastResults[`${file.path}#${st.slug}`]" class="col-12 text-caption text-positive q-pt-xs">
            {{ lastResults[`${file.path}#${st.slug}`] }}
          </div>
        </div>
      </div>
    </q-expansion-item>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, ref } from 'vue';
import { useQuasar } from 'quasar';

import { useCampaign } from 'src/store/campaign';
import { evaluateLivingTruths } from 'src/lib/livingTruths';
import { ORACLE_FILES, resolveTag } from 'src/lib/structures';

export default defineComponent({
  name: 'OWasteforged',
  setup() {
    const campaign = useCampaign();
    const $q = useQuasar();
    const filter = ref('');
    const lastResults = ref<Record<string, string>>({});

    const filteredFiles = computed(() => {
      const q = (filter.value || '').trim().toLowerCase();
      if (!q) return ORACLE_FILES;
      return ORACLE_FILES.filter(
        (f) =>
          f.title.toLowerCase().includes(q) ||
          f.origem.toLowerCase().includes(q) ||
          f.subtables.some((st) => st.title.toLowerCase().includes(q))
      );
    });

    const rollSubtable = (filePath: string, slug: string) => {
      const key = `${filePath}#${slug}`;
      const livingTruths = evaluateLivingTruths(campaign.data);
      const res = resolveTag(`[${key}]`, 0, {
        livingTruths,
        weirdnessMode: campaign.data.weirdnessMode || livingTruths.weirdnessMode,
      });
      let text = res.text;
      if (res.weirdness?.triggered && res.weirdness.text) {
        text += ` | ☢ BIZARRICE (${res.weirdness.dice}: ${res.weirdness.roll}): ${res.weirdness.text}`;
      }
      lastResults.value[key] = text;
    };

    const saveSubtable = (filePath: string, slug: string, title: string) => {
      const key = `${filePath}#${slug}`;
      const val = lastResults.value[key];
      if (!val) return;
      campaign.appendToJournal(0, `<div class="note oracle"><b>[${title}: ${val}]</b>&nbsp;</div>`);
      $q.notify({ message: 'Oráculo salvo no Diário.', color: 'positive', timeout: 1200 });
    };

    return {
      filter,
      filteredFiles,
      lastResults,
      rollSubtable,
      saveSubtable,
    };
  },
});
</script>
