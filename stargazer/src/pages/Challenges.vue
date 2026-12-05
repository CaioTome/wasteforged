<template>
  <q-page padding>
    <!-- Vows -->
    <q-expansion-item
      v-model="vowsOpen"
      id="vows"
      class="q-mb-sm"
      header-class="sf-header text-h4 q-px-xs"
    >
      <template v-slot:header>
        <q-item-section>
          <div class="row items-center q-gutter-xs">
            <span>{{ $t('challenges.vows') }}</span>
            <span class="text-subtitle1 text-grey-5">({{ campaign.data.character.vows.length }})</span>
          </div>
        </q-item-section>
        <q-item-section side>
          <div class="row items-center q-gutter-xs">
            <q-btn
              outline
              dense
              no-caps
              size="sm"
              color="info"
              icon="mdi-radio-tower"
              label="📻 Rádio do Ermo"
              @click.stop="tuneSessionRadio"
            />
            <q-btn
              outline
              dense
              no-caps
              size="sm"
              color="primary"
              icon="mdi-campfire"
              :label="$t('character.sojournBtn')"
              @click.stop="sojournOpen = true"
            />
            <q-btn icon="add_circle" flat dense @click.stop="addVow" />
          </div>
        </q-item-section>
      </template>

      <div class="q-pt-xs">
        <progress-track
          class="q-mb-md"
          v-for="(vow, vIndex) in campaign.data.character.vows"
          :key="vIndex"
          v-model="campaign.data.character.vows[vIndex]"
        >
          <template v-slot:action v-if="config.data.edit">
            <q-btn class="col-shrink" icon="delete" flat dense @click="removeVow(vIndex)" />
          </template>
        </progress-track>
      </div>
    </q-expansion-item>

    <q-separator />

    <!-- Progress -->
    <q-expansion-item
      v-model="progressOpen"
      id="progress"
      class="q-my-sm"
      header-class="sf-header text-h4 q-px-xs"
    >
      <template v-slot:header>
        <q-item-section>
          <div class="row items-center q-gutter-xs">
            <span>{{ $t('challenges.progress') }}</span>
            <span class="text-subtitle1 text-grey-5">({{ campaign.data.progressTracks.length }})</span>
          </div>
        </q-item-section>
        <q-item-section side>
          <q-btn icon="add_circle" flat dense @click.stop="addTrack" />
        </q-item-section>
      </template>

      <div class="q-pt-xs">
        <progress-track
          class="q-mb-md"
          v-for="(track, pIndex) in campaign.data.progressTracks"
          :key="pIndex"
          v-model="campaign.data.progressTracks[pIndex]"
        >
          <template v-slot:action v-if="config.data.edit">
            <q-btn class="col-shrink" icon="delete" flat dense @click="removeTrack(pIndex)" />
          </template>
        </progress-track>
      </div>
    </q-expansion-item>

    <q-separator />

    <!-- Clocks -->
    <q-expansion-item
      v-model="clocksOpen"
      id="clocks"
      class="q-mt-sm"
      header-class="sf-header text-h4 q-px-xs"
    >
      <template v-slot:header>
        <q-item-section>
          <div class="row items-center q-gutter-xs">
            <span>{{ $t('challenges.clocks') }}</span>
            <span class="text-subtitle1 text-grey-5">({{ campaign.data.character.clocks?.length || 0 }})</span>
          </div>
        </q-item-section>
        <q-item-section side>
          <q-btn icon="add_circle" flat dense @click.stop="addClock" />
        </q-item-section>
      </template>

      <div class="q-pt-xs">
        <clocks class="q-mb-sm" all />
      </div>
    </q-expansion-item>
    <sojourn-modal v-model="sojournOpen" />
  </q-page>
</template>

<script lang="ts">
import { useCampaign } from 'src/store/campaign';
import { defineComponent, ref } from 'vue';

import ProgressTrack from 'src/components/Tracks/ProgressTrack.vue';
import Clocks from 'src/components/Tracks/Clocks.vue';
import SojournModal from 'src/components/Widgets/SojournModal.vue';
import { NewClock, NewProgressTrack } from 'src/lib/tracks';
import { useConfig } from 'src/store/config';
import { useQuasar } from 'quasar';
import { evaluateLivingTruths } from 'src/lib/livingTruths';
import { tuneWastelandRadio } from 'src/lib/structures';

export default defineComponent({
  name: 'Challenges',
  components: { ProgressTrack, Clocks, SojournModal },
  setup() {
    const campaign = useCampaign();
    const config = useConfig();
    const $q = useQuasar();

    const tuneSessionRadio = () => {
      const lt = evaluateLivingTruths(campaign.data);
      const radio = tuneWastelandRadio(campaign.data.character.clocks || [], { livingTruths: lt });
      campaign.appendToJournal(0, radio.formattedHtml);
      $q.notify({ message: '📻 Rádio do Ermo sintonizada e registrada no Diário!', color: 'info', timeout: 2000 });
    };

    const vowsOpen = ref(true);
    const progressOpen = ref(true);
    const clocksOpen = ref(true);
    const sojournOpen = ref(false);

    const addVow = () => {
      vowsOpen.value = true;
      campaign.data.character.vows.unshift(NewProgressTrack());
    };
    const removeVow = (index: number) => campaign.data.character.vows.splice(index, 1);

    const addTrack = () => {
      progressOpen.value = true;
      campaign.data.progressTracks.unshift(NewProgressTrack());
    };
    const removeTrack = (index: number) => campaign.data.progressTracks.splice(index, 1);

    const addClock = () => {
      clocksOpen.value = true;
      if (!campaign.data.character.clocks) campaign.data.character.clocks = [];
      campaign.data.character.clocks.unshift(NewClock());
    };
    const removeClock = (index: number) => campaign.data.character.clocks.splice(index, 1);

    return {
      campaign,
      config,
      vowsOpen,
      progressOpen,
      clocksOpen,
      sojournOpen,
      tuneSessionRadio,
      addVow,
      removeVow,
      addTrack,
      removeTrack,
      addClock,
      removeClock,
    };
  },
});
</script>
