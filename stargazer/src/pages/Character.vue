<template>
  <q-page padding>
    <!-- Name, pronouns, callsign etc -->
    <div class="row q-col-gutter-sm items-stretch q-mb-sm" id="top">
      <div class="col-12 col-sm-4">
        <name-input
          class="q-mb-xs"
          kind="character"
          hide-roll
          :label="$t('common.name')"
          v-model="campaign.data.character.name"
        />
        <name-input
          class="q-mb-xs"
          kind="callsign"
          hide-roll
          :label="$t('character.callsign')"
          v-model="campaign.data.character.callsign"
        />
        <i-input :label="$t('character.pronouns')" v-model="campaign.data.character.pronouns" />
      </div>

      <div class="col-12 col-sm-8">
        <q-input
          class="character-characteristics"
          type="textarea"
          :rows="1"
          dense
          standout="bg-blue-grey text-white"
          :input-style="{ color: '#ECEFF4', textAlign: 'justify', resize: 'none' }"
          :label="$t('character.characteristics')"
          v-model="campaign.data.character.characteristics"
          debounce="500"
        />
      </div>
    </div>

    <!-- Momentum -->
    <div class="row justify-between items-center" v-if="$q.screen.gt.xs">
      <span class="col-shrink text-bold q-mx-sm">{{ $t('character.momentum') }}</span>
      <resource-track class="col-grow" v-model="campaign.data.character.tracks.momentum" />
      <q-input
        class="col-xs-2 col-sm-1 col-1"
        :label="$t('common.max')"
        type="number"
        :max="10"
        :min="-6"
        v-model.number="campaign.data.character.tracks.momentum.max"
        dense
        borderless
      />
      <q-input
        class="col-xs-2 col-sm-1 col-1"
        :label="$t('common.reset')"
        type="number"
        :max="4"
        :min="0"
        v-model.number="campaign.data.character.tracks.momentum.reset"
        dense
        borderless
      />
      <q-btn class="col-shrink" icon="mdi-fire" @click="burnMomentum" flat dense>
        <q-tooltip>{{ $t('character.burnMomentum') }}</q-tooltip>
      </q-btn>
    </div>
    <div v-else>
      <div class="row items-center">
        <span class="col-grow text-h6">{{ $t('character.momentum') }}</span>
        <q-input
          class="col-xs-2 col-sm-1 col-1"
          :label="$t('common.max')"
          type="number"
          :max="10"
          :min="-6"
          v-model.number="campaign.data.character.tracks.momentum.max"
          dense
          borderless
        />
        <q-input
          class="col-xs-2 col-sm-1 col-1"
          :label="$t('common.reset')"
          type="number"
          :max="4"
          :min="0"
          v-model.number="campaign.data.character.tracks.momentum.reset"
          dense
          borderless
        />
        <q-btn class="col-shrink" icon="mdi-fire" @click="burnMomentum" flat dense>
          <q-tooltip>{{ $t('character.burnMomentum') }}</q-tooltip>
        </q-btn>
      </div>
      <resource-track class="row full-width" v-model="campaign.data.character.tracks.momentum" />
    </div>

    <q-separator />

    <!-- Tracks -->
    <div class="row justify-between items-center" v-if="$q.screen.gt.xs">
      <span class="col-shrink text-bold q-mx-sm">{{ $t('character.health') }}</span>
      <resource-track
        class="col-grow"
        v-model="campaign.data.character.tracks.health"
        :blocked-right="effectiveBlocked"
      />
      <q-btn
        v-if="campaign.data.character.tracks.health.value === 0"
        flat
        dense
        round
        size="sm"
        color="negative"
        icon="mdi-heart-broken"
        @click="openSuffer('endureHarm')"
      >
        <q-tooltip>{{ $t('combat.moveTitles.endureHarm') }}</q-tooltip>
      </q-btn>
      <q-separator vertical />

      <span class="col-shrink text-bold q-mx-sm">{{ $t('character.spirit') }}</span>
      <resource-track class="col-grow" v-model="campaign.data.character.tracks.spirit" />
      <q-btn
        v-if="campaign.data.character.tracks.spirit.value === 0"
        flat
        dense
        round
        size="sm"
        color="negative"
        icon="mdi-head-flash"
        @click="openSuffer('endureStress')"
      >
        <q-tooltip>{{ $t('combat.moveTitles.endureStress') }}</q-tooltip>
      </q-btn>
      <q-separator vertical />

      <span class="col-shrink text-bold q-mx-sm">{{ $t('character.supply') }}</span>
      <resource-track class="col-grow" v-model="campaign.data.character.tracks.supply" />
      <q-btn
        v-if="campaign.data.character.tracks.supply.value === 0"
        flat
        dense
        round
        size="sm"
        color="negative"
        icon="mdi-package-down"
        @click="openSuffer('sacrificeResources')"
      >
        <q-tooltip>{{ $t('combat.moveTitles.sacrificeResources') }}</q-tooltip>
      </q-btn>
      <q-btn
        flat
        dense
        no-caps
        size="sm"
        color="primary"
        icon="mdi-campfire"
        class="q-ml-xs"
        :label="$t('character.sojournBtn')"
        @click="sojournOpen = true"
      />
      <q-btn
        flat
        dense
        no-caps
        size="sm"
        color="negative"
        icon="mdi-alert-outline"
        class="q-ml-xs"
        :label="$t('combat.suffer.openDialogBtn')"
        @click="openSuffer()"
      />
    </div>
    <div v-else>
      <div class="row justify-between items-center">
        <span class="col-2 text-bold">{{ $t('character.health') }}</span>
        <resource-track
          class="col-grow"
          v-model="campaign.data.character.tracks.health"
          :blocked-right="effectiveBlocked"
        />
        <q-btn
          v-if="campaign.data.character.tracks.health.value === 0"
          flat
          dense
          round
          size="sm"
          color="negative"
          icon="mdi-heart-broken"
          @click="openSuffer('endureHarm')"
        />
      </div>

      <div class="row justify-between items-center">
        <span class="col-2 text-bold">{{ $t('character.spirit') }}</span>
        <resource-track class="col-grow" v-model="campaign.data.character.tracks.spirit" />
        <q-btn
          v-if="campaign.data.character.tracks.spirit.value === 0"
          flat
          dense
          round
          size="sm"
          color="negative"
          icon="mdi-head-flash"
          @click="openSuffer('endureStress')"
        />
      </div>

      <div class="row justify-between items-center">
        <span class="col-2 text-bold">{{ $t('character.supply') }}</span>
        <resource-track class="col-grow" v-model="campaign.data.character.tracks.supply" />
        <q-btn
          v-if="campaign.data.character.tracks.supply.value === 0"
          flat
          dense
          round
          size="sm"
          color="negative"
          icon="mdi-package-down"
          @click="openSuffer('sacrificeResources')"
        />
      </div>

      <div class="row justify-end q-gutter-xs q-my-xs">
        <q-btn
          outline
          dense
          no-caps
          size="sm"
          color="primary"
          icon="mdi-campfire"
          :label="$t('character.sojournBtn')"
          @click="sojournOpen = true"
        />
        <q-btn
          outline
          dense
          no-caps
          size="sm"
          color="negative"
          icon="mdi-alert-outline"
          :label="$t('combat.suffer.openDialogBtn')"
          @click="openSuffer()"
        />
      </div>
    </div>

    <q-separator />

    <!-- Stats -->
    <stats class="q-mt-md" v-model="campaign.data.character.stats" />

    <!-- Chems & Medical Kit -->
    <chems-bar class="q-mt-md" @suffer-stress="openSuffer('endureStress')" />

    <!-- Contamination Track -->
    <contamination-track
      v-if="campaign.data.character.contamination"
      class="q-mt-md"
      v-model="campaign.data.character.contamination"
    />

    <i-input class="q-mt-md q-mb-md" :label="$t('character.gearNotes')" v-model="campaign.data.character.gear" autogrow />

    <scrap-ledger
      v-if="config.data.wealthTrack && campaign.data.character.scrapLedger"
      class="q-mb-md"
      v-model="campaign.data.character.scrapLedger"
    />

    <q-separator />

    <!-- Legacy tracks -->
    <div class="text-h4 sf-header text-center q-mt-md q-mb-sm" id="legacies">{{ $t('character.legacyTracks') }}</div>
    <legacy-track :name="$t('character.quests')" v-model="campaign.data.character.legacies.quests" />
    <q-separator />
    <legacy-track :name="$t('character.bonds')" v-model="campaign.data.character.legacies.bonds" />
    <q-separator />
    <legacy-track :name="$t('character.discoveries')" v-model="campaign.data.character.legacies.discoveries" />

    <q-separator />

    <div class="row">
      <!-- Impacts -->
      <div class="col-12 text-h4 sf-header text-center q-pt-md" id="impacts">{{ $t('character.impacts') }}</div>
      <div class="col-xs-6 col-sm-3 col-3" v-for="(set, setIndex) in campaign.data.character.impacts" :key="setIndex">
        <div class="text-bold">{{ $t(`impacts.categories.${setIndex}`) }}</div>
        <q-checkbox
          class="row"
          v-for="(impact, iIndex) in campaign.data.character.impacts[setIndex]"
          :key="iIndex"
          :label="$t(`impacts.items.${impact.name}`)"
          v-model="campaign.data.character.impacts[setIndex][iIndex].marked"
          @click="markImpact"
        >
        </q-checkbox>
      </div>
    </div>

    <suffer-move-dialog v-model="sufferDialogOpen" :initial-move="sufferInitialMove" />
    <sojourn-modal v-model="sojournOpen" />
  </q-page>
</template>

<script lang="ts">
import { computed, defineComponent, ref } from 'vue';

import { useCampaign } from 'src/store/campaign';
import { useConfig } from 'src/store/config';
import { recalculateMomentumLimits } from 'src/lib/tracks';
import {
  NewChemState,
  NewContaminationTrack,
  NewScrapLedger,
  getEffectiveContaminationBlocks,
} from 'src/lib/wasteforgedHelpers';

import Stats from 'src/components/Stats/Stats.vue';
import ResourceTrack from 'src/components/Tracks/ResourceTrack.vue';
import LegacyTrack from 'src/components/Tracks/LegacyTrack.vue';
import ContaminationTrack from 'src/components/Tracks/ContaminationTrack.vue';
import ScrapLedger from 'src/components/Tracks/ScrapLedger.vue';
import ChemsBar from 'src/components/Widgets/ChemsBar.vue';
import IInput from 'src/components/Widgets/IInput.vue';
import NameInput from 'src/components/Widgets/NameInput.vue';
import SufferMoveDialog from 'src/components/Combat/SufferMoveDialog.vue';
import SojournModal from 'src/components/Widgets/SojournModal.vue';
import { SufferMoveId } from 'src/components/Combat/types';

export default defineComponent({
  name: 'Character',
  components: {
    LegacyTrack,
    ResourceTrack,
    ContaminationTrack,
    ScrapLedger,
    ChemsBar,
    Stats,
    IInput,
    NameInput,
    SufferMoveDialog,
    SojournModal,
  },
  setup() {
    const campaign = useCampaign();
    if (!campaign.data.character.contamination) {
      campaign.data.character.contamination = NewContaminationTrack();
    }
    if (!campaign.data.character.scrapLedger) {
      campaign.data.character.scrapLedger = NewScrapLedger();
    }
    if (!campaign.data.character.chems) {
      campaign.data.character.chems = NewChemState();
    }

    const effectiveBlocked = computed(() => getEffectiveContaminationBlocks(campaign.data.character));
    const sufferDialogOpen = ref(false);
    const sufferInitialMove = ref<SufferMoveId | undefined>(undefined);
    const sojournOpen = ref(false);

    const openSuffer = (move?: SufferMoveId): void => {
      sufferInitialMove.value = move;
      sufferDialogOpen.value = true;
    };

    const markImpact = () => {
      recalculateMomentumLimits(campaign.data.character);
    };

    const burnMomentum = () => {
      const n = Number(campaign.data.character.tracks.momentum.reset) || 0;
      campaign.data.character.tracks.momentum.value = n;
    };

    const config = useConfig();

    return {
      campaign,
      effectiveBlocked,
      sufferDialogOpen,
      sufferInitialMove,
      sojournOpen,
      openSuffer,

      markImpact,

      burnMomentum,
      config,
    };
  },
});
</script>

<style lang="scss" scoped>
.character-characteristics {
  height: 100%;

  :deep(.q-field__inner),
  :deep(.q-field__control),
  :deep(.q-field__control-container) {
    height: 100%;
  }

  :deep(textarea) {
    height: 100% !important;
    min-height: 88px;
    overflow-y: auto;
    text-align: justify;
    resize: none;
  }
}
</style>
