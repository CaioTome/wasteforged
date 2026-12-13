<template>
  <q-page padding>
    <!-- Factions -->
    <q-expansion-item v-model="factionsOpen" class="q-mb-sm">
      <template v-slot:header>
        <q-item-section>
          <div class="row items-center q-gutter-xs sf-header text-h4">
            <span>{{ $t('campaign.factions') }}</span>
            <span class="text-subtitle1 text-grey-5">({{ campaign.data.factions.length }})</span>
          </div>
        </q-item-section>
        <q-item-section side>
          <div class="row items-center q-gutter-xs">
            <q-btn icon="mdi-dice-6" color="primary" flat dense @click.stop="generateAndAddFaction">
              <q-tooltip>{{ $t('faction.generate') }}</q-tooltip>
            </q-btn>
            <q-btn icon="add_circle" flat dense @click.stop="addFaction">
              <q-tooltip>{{ $t('common.add') }}</q-tooltip>
            </q-btn>
          </div>
        </q-item-section>
      </template>
      <div class="q-pt-xs">
        <faction
          v-for="(f, i) in campaign.data.factions"
          :key="f.id || i"
          v-model="campaign.data.factions[i]"
          :initial-open="expandedFactionIds.has(f.id)"
          @delete="removeFaction(i)"
        />
      </div>
    </q-expansion-item>

    <q-separator class="q-my-sm" />

    <!-- Relationships (Connections & Specialists) -->
    <q-expansion-item v-model="relationshipsOpen" class="q-mb-sm">
      <template v-slot:header>
        <q-item-section>
          <div class="row items-center q-gutter-xs sf-header text-h4">
            <span>{{ $t('relationships.title') }}</span>
            <span class="text-subtitle1 text-grey-5">({{ relationshipsList.length }})</span>
          </div>
        </q-item-section>
        <q-item-section side>
          <div class="row items-center q-gutter-xs">
            <q-btn icon="mdi-dice-6" color="primary" flat dense @click.stop="generateAndAddRelationship">
              <q-tooltip>{{ $t('relationships.generate') }}</q-tooltip>
            </q-btn>
            <q-btn icon="add_circle" flat dense @click.stop="addRelationship">
              <q-tooltip>{{ $t('common.add') }}</q-tooltip>
            </q-btn>
          </div>
        </q-item-section>
      </template>
      <div class="q-pt-xs">
        <div v-if="relationshipsList.length === 0" class="text-center text-grey-5 q-py-md">
          {{ $t('relationships.empty') }}
        </div>
        <relationship
          v-for="(rel, i) in relationshipsList"
          :key="rel.id || i"
          v-model="relationshipsList[i]"
          :initial-open="expandedRelationshipIds.has(rel.id)"
          @delete="removeRelationship(i)"
        />
      </div>
    </q-expansion-item>

    <q-separator class="q-my-sm" />

    <!-- Reputation (Fame & Infamy per Faction) -->
    <q-expansion-item v-model="reputationOpen" class="q-mb-sm">
      <template v-slot:header>
        <q-item-section>
          <div class="row items-center q-gutter-xs sf-header text-h4">
            <span>{{ $t('reputation.title') }}</span>
            <span class="text-subtitle1 text-grey-5">({{ campaign.data.factions.length }})</span>
          </div>
        </q-item-section>
      </template>
      <div class="q-pt-xs">
        <div class="text-caption text-grey-5 q-mb-sm">
          {{ $t('reputation.hint') }}
        </div>
        <div v-if="campaign.data.factions.length === 0" class="text-center text-grey-5 q-py-md">
          {{ $t('reputation.empty') }}
        </div>
        <faction-reputation
          v-for="(f, i) in campaign.data.factions"
          :key="`rep-${f.id || i}`"
          v-model="campaign.data.factions[i]"
        />
      </div>
    </q-expansion-item>

  </q-page>
</template>

<script lang="ts">
import { computed, defineComponent, ref } from 'vue';

import { IRelationship } from 'src/components/models';
import { useCampaign } from 'src/store/campaign';

import { NewFaction, NewRelationship } from 'src/lib/campaign';
import { generateFaction, generateRelationship } from 'src/lib/generators';

import Faction from 'src/components/Faction.vue';
import FactionReputation from 'src/components/FactionReputation.vue';
import Relationship from 'src/components/Relationship.vue';

export default defineComponent({
  name: 'CampaignPage',
  components: { Faction, FactionReputation, Relationship },
  setup() {
    const campaign = useCampaign();

    const factionsOpen = ref(false);
    const relationshipsOpen = ref(false);
    const reputationOpen = ref(false);
    const expandedFactionIds = ref<Set<string>>(new Set());
    const expandedRelationshipIds = ref<Set<string>>(new Set());

    const relationshipsList = computed((): IRelationship[] => {
      return campaign.data.relationships || [];
    });

    const ensureRelationships = (): IRelationship[] => {
      if (!campaign.data.relationships) {
        campaign.data.relationships = [];
      }
      return campaign.data.relationships;
    };

    const addFaction = () => {
      factionsOpen.value = true;
      const f = NewFaction();
      expandedFactionIds.value.add(f.id);
      campaign.data.factions.unshift(f);
    };
    const generateAndAddFaction = () => {
      factionsOpen.value = true;
      const f = generateFaction();
      expandedFactionIds.value.add(f.id);
      campaign.data.factions.unshift(f);
    };
    const removeFaction = (index: number) => {
      campaign.data.factions.splice(index, 1);
    };

    const addRelationship = () => {
      relationshipsOpen.value = true;
      const rel = NewRelationship();
      expandedRelationshipIds.value.add(rel.id);
      ensureRelationships().unshift(rel);
    };
    const generateAndAddRelationship = () => {
      relationshipsOpen.value = true;
      const rel = generateRelationship();
      expandedRelationshipIds.value.add(rel.id);
      ensureRelationships().unshift(rel);
    };
    const removeRelationship = (index: number) => {
      ensureRelationships().splice(index, 1);
    };

    return {
      campaign,
      factionsOpen,
      relationshipsOpen,
      reputationOpen,
      expandedFactionIds,
      expandedRelationshipIds,
      relationshipsList,
      addFaction,
      generateAndAddFaction,
      removeFaction,
      addRelationship,
      generateAndAddRelationship,
      removeRelationship,
    };
  },
});
</script>
