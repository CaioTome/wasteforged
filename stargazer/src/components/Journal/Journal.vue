<template>
  <div class="row full-width items-center q-pl-md q-pr-sm q-mt-sm">
    <span class="col-shrink text-h4 q-pr-sm sf-header">{{ $t('journal.header') }}</span>
    <q-input
      v-model="filter"
      class="col-grow q-mb-sm"
      dense
      outlined
      debounce="500"
      clearable
      :label="$t('journal.searchPlaceholder')"
    >
      <template v-slot:before>
        <q-btn class="col-shrink" icon="add_circle" flat dense @click="addJournal">
          <q-tooltip>{{ $t('journal.addEntryTip') }}</q-tooltip>
        </q-btn>
      </template>

      <template v-slot:prepend>
        <q-icon name="search" />
      </template>

      <template v-slot:after>
        <q-btn
          :icon="pinnedOnly ? 'mdi-pin' : 'mdi-pin-off'"
          :color="pinnedOnly ? 'primary' : undefined"
          flat
          dense
          @click="pinnedOnly = !pinnedOnly"
        >
          <q-tooltip>{{ $t('journal.pinnedOnlyTip') }}</q-tooltip>
        </q-btn>
        <q-btn
          :icon="compactMode ? 'view_headline' : 'view_agenda'"
          :color="compactMode ? 'primary' : undefined"
          flat
          dense
          @click="compactMode = !compactMode"
        >
          <q-tooltip>{{ $t('journal.compactModeTip') }}</q-tooltip>
        </q-btn>
        <q-btn
          :icon="sortDescending ? 'mdi-sort-descending' : 'mdi-sort-ascending'"
          flat
          dense
          @click="journalSortByTitle"
        >
          <q-tooltip>{{ $t(sortDescending ? 'journal.sortDescTip' : 'journal.sortAscTip') }}</q-tooltip>
        </q-btn>
      </template>
    </q-input>
  </div>

  <!-- Pinned -->
  <div v-for="(journal, index) in campaign.data.journal" :key="index">
    <journal-entry
      v-if="journal.pinned && showJournal(journal)"
      :index="index"
      :open="!compactMode"
      :compact="compactMode"
      @imgUpload="
        journalEntryID = index;
        imageToLoad = null;
        showImageLoad = true;
      "
      @remove="removeJournal(index)"
    />
  </div>

  <!-- Not pinned -->
  <div v-for="(journal, index) in campaign.data.journal" :key="index">
    <journal-entry
      v-if="!pinnedOnly && showJournal(journal) && !journal.pinned"
      :index="index"
      :open="!compactMode && index === 0"
      :compact="compactMode"
      @imgUpload="
        journalEntryID = index;
        imageToLoad = null;
        showImageLoad = true;
      "
      @remove="removeJournal(index)"
    />
  </div>

  <q-dialog v-model="showImageLoad" :maximized="$q.screen.lt.sm || $q.platform.is.mobile">
    <q-card class="card-bg">
      <q-card-section class="text-center text-bold bg-secondary">{{ $t('journal.uploadImage') }}</q-card-section>

      <q-card-section>
        <q-file
          v-model="imageToLoad"
          outlined
          :label="$t('journal.selectImage')"
          accept="image/*"
        />
      </q-card-section>

      <q-card-section>
        <q-select
          :label="$t('journal.float')"
          v-model="imageFloatSelect"
          :options="imageFloatOpts"
          map-options
          emit-value
          dense
          :hint="$t('journal.floatHint')"
        />
      </q-card-section>

      <q-card-actions align="center">
        <q-btn :label="$t('common.save')" flat color="primary" :disable="!imageToLoad" @click="loadImage" />
        <q-btn :label="$t('common.close')" flat color="warning" dense @click="showImageLoad = false" />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script lang="ts">
/* eslint-disable no-unused-vars */
import { computed, defineComponent, ref } from 'vue';
import { useI18n } from 'vue-i18n';

import { IJournalEntry } from '../models';

import { useCampaign } from 'src/store/campaign';
import { useConfig } from 'src/store/config';

import { NewJournal } from 'src/lib/campaign';
import { enumOptions } from 'src/i18n';

import JournalEntry from 'src/components/Journal/JournalEntry.vue';

export default defineComponent({
  name: 'Journal',
  components: { JournalEntry },
  setup() {
    const { t } = useI18n();
    const campaign = useCampaign();
    const config = useConfig();

    const addJournal = () => campaign.data.journal.unshift(NewJournal());
    const removeJournal = (index: number) => {
      if (window.confirm(t('journal.deleteConfirm'))) campaign.data.journal.splice(index, 1);
    };

    const filter = ref('');
    const compactMode = ref(false);
    const pinnedOnly = ref(false);
    const showJournal = (journal: IJournalEntry): boolean => {
      if (filter.value === '' || filter.value === null) {
        return true;
      }

      const query = filter.value.toLowerCase();
      if (journal.title !== undefined && journal.title.toLowerCase().includes(query)) {
        return true;
      }

      if (journal.content !== undefined && journal.content.toLowerCase().includes(query)) {
        return true;
      }
      return false;
    };

    const sortDescending = ref(true);
    const naturalCompare = (a: string, b: string): number =>
      a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
    const journalSortByTitle = () => {
      const desc = sortDescending.value;
      campaign.data.journal.sort((a: IJournalEntry, b: IJournalEntry) => {
        const cmp = naturalCompare(a.title || '', b.title || '');
        return desc ? -cmp : cmp;
      });
      sortDescending.value = !desc;
    };

    enum imageFloat {
      Left = 'left',
      Right = 'right',
      None = 'none',
    }
    const imageFloatSelect = ref(imageFloat.None);
    const imageFloatOpts = computed(() => enumOptions(Object.values(imageFloat), 'journal.imageFloat'));
    const imageToLoad = ref<File | null>(null);
    const journalEntryID = ref(0);
    const showImageLoad = ref(false);
    const loadImage = () => {
      if (!imageToLoad.value) return;
      const f: File = imageToLoad.value;

      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = ev.target?.result;
        let imgClass = 'journal-img';
        if (imageFloatSelect.value === imageFloat.Left) {
          imgClass += ' float-left';
        }
        if (imageFloatSelect.value === imageFloat.Right) {
          imgClass += ' float-right';
        }
        campaign.appendToJournal(journalEntryID.value, `<img class="${imgClass}" src="${img as string}" />`);
      };

      reader.readAsDataURL(f);
      showImageLoad.value = false;
    };

    return {
      showJournal,
      addJournal,
      removeJournal,
      sortDescending,
      journalSortByTitle,
      loadImage,
      showImageLoad,
      imageFloat,
      imageFloatOpts,
      imageToLoad,
      imageFloatSelect,
      journalEntryID,
      filter,
      compactMode,
      pinnedOnly,
      config,
      campaign,
    };
  },
});
</script>

<style lang="sass">
.journal-img
  max-width: 100%
  max-height: 300px
  margin: 5px

.float-left
  float: left
  clear: right

.float-right
  float: right
  clear: left
</style>
