<template>
  <q-page padding>
    <!-- Missions (vows) -->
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
          <q-btn icon="add_circle" flat dense @click.stop="addVow" />
        </q-item-section>
      </template>

      <div class="q-pt-xs">
        <progress-track
          class="q-mb-md"
          v-for="(vow, vIndex) in campaign.data.character.vows"
          :key="vow.id || vIndex"
          v-model="campaign.data.character.vows[vIndex]"
          collapsible
          allow-subtracks
          :initial-open="Boolean(vow.id && expandedVowIds.has(vow.id))"
        >
          <template v-slot:action v-if="config.data.edit">
            <q-btn class="col-shrink" icon="delete" flat dense @click="removeVow(vIndex)" />
          </template>
        </progress-track>
      </div>
    </q-expansion-item>

    <q-separator />

    <!-- Progress (standalone tracks) -->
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
          :key="track.id || pIndex"
          v-model="campaign.data.progressTracks[pIndex]"
          collapsible
          :initial-open="Boolean(track.id && expandedTrackIds.has(track.id))"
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
  </q-page>
</template>

<script lang="ts">
import { useCampaign } from 'src/store/campaign';
import { defineComponent, ref } from 'vue';

import ProgressTrack from 'src/components/Tracks/ProgressTrack.vue';
import Clocks from 'src/components/Tracks/Clocks.vue';
import { NewClock, NewProgressTrack } from 'src/lib/tracks';
import { useConfig } from 'src/store/config';

export default defineComponent({
  name: 'Challenges',
  components: { ProgressTrack, Clocks },
  setup() {
    const campaign = useCampaign();
    const config = useConfig();

    const vowsOpen = ref(true);
    const progressOpen = ref(true);
    const clocksOpen = ref(true);

    const expandedVowIds = ref<Set<string>>(new Set());
    const expandedTrackIds = ref<Set<string>>(new Set());

    const addVow = () => {
      vowsOpen.value = true;
      const vow = NewProgressTrack();
      if (vow.id) expandedVowIds.value.add(vow.id);
      campaign.data.character.vows.unshift(vow);
    };
    const removeVow = (index: number) => campaign.data.character.vows.splice(index, 1);

    const addTrack = () => {
      progressOpen.value = true;
      const track = NewProgressTrack();
      if (track.id) expandedTrackIds.value.add(track.id);
      campaign.data.progressTracks.unshift(track);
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
      expandedVowIds,
      expandedTrackIds,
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
