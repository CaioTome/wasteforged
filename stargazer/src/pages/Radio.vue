<template>
  <q-page padding class="pip-radio-page">
    <div class="pip-subbar row items-center q-gutter-xs q-mb-md">
      <q-btn
        v-for="tab in radioTabs"
        :key="tab.id"
        flat
        dense
        no-caps
        class="pip-mono pip-subtab-btn"
        :class="{ 'pip-subtab-btn--active': activeTab === tab.id }"
        @click="activeTab = tab.id"
      >
        <pip-icon :name="tab.icon" size="16px" class="q-mr-xs" />
        <span>{{ $t(tab.labelKey) }}</span>
      </q-btn>
    </div>

    <div v-show="activeTab === 'oracles'" class="pip-radio-panel">
      <oracles />
    </div>

    <div v-show="activeTab === 'structures'" class="pip-radio-panel">
      <wasteforged-structures />
    </div>

    <div v-show="activeTab === 'moves'" class="pip-radio-panel">
      <moves />
    </div>

    <div v-show="activeTab === 'reference'" class="pip-radio-panel">
      <reference-dictionary />
    </div>
  </q-page>
</template>

<script lang="ts">
import { defineComponent, ref } from 'vue';
import Oracles from 'src/components/Oracles/Oracles.vue';
import WasteforgedStructures from 'src/components/Oracles/WasteforgedStructures.vue';
import Moves from 'src/components/Moves/Moves.vue';
import ReferenceDictionary from 'src/components/Reference/ReferenceDictionary.vue';
import PipIcon from 'src/components/Widgets/PipIcon.vue';

type RadioTabId = 'oracles' | 'structures' | 'moves' | 'reference';

export default defineComponent({
  name: 'RadioPage',
  components: {
    Oracles,
    WasteforgedStructures,
    Moves,
    ReferenceDictionary,
    PipIcon,
  },
  setup() {
    const activeTab = ref<RadioTabId>('oracles');

    const radioTabs: Array<{ id: RadioTabId; labelKey: string; icon: string }> = [
      { id: 'oracles', labelKey: 'nav.subTabs.frequencies', icon: 'fo4:marker/radio-signal' },
      { id: 'structures', labelKey: 'nav.subTabs.structures', icon: 'fo4:marker/radio-tower' },
      { id: 'moves', labelKey: 'nav.subTabs.moves', icon: 'mdi-file-document-multiple' },
      { id: 'reference', labelKey: 'nav.subTabs.reference', icon: 'mdi-book-open-variant' },
    ];

    return {
      activeTab,
      radioTabs,
    };
  },
});
</script>

<style lang="scss" scoped>
.pip-radio-page {
  max-width: 1120px;
  margin: 0 auto;
}

.pip-subbar {
  border-bottom: 1px solid var(--pip-border);
  padding-bottom: 6px;
}

.pip-subtab-btn {
  color: var(--pip-phosphor-mid);
  border: 1px solid transparent;
  padding: 2px 10px;
  font-size: 0.85rem;
  letter-spacing: 0.05em;
}

.pip-subtab-btn--active {
  color: var(--pip-phosphor);
  border-color: var(--pip-phosphor);
  background: var(--pip-glow-soft);
  text-shadow: 0 0 6px var(--pip-glow);
}
</style>
