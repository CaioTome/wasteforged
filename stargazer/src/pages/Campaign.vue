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
            <q-btn icon="mdi-account-arrow-left" flat dense @click.stop="showNpcImport = true">
              <q-tooltip>{{ $t('relationships.importNpc') }}</q-tooltip>
            </q-btn>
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

    <!-- Import NPC from Sector Dialog -->
    <q-dialog v-model="showNpcImport" :maximized="$q.screen.lt.sm">
      <q-card class="card-bg" style="width: 560px; max-width: 95vw">
        <q-card-section class="row items-center justify-between bg-secondary q-py-sm">
          <div class="text-h6 sf-header">{{ $t('relationships.importNpc') }}</div>
          <q-btn flat dense icon="close" @click="showNpcImport = false" />
        </q-card-section>
        <q-card-section style="max-height: 65vh; overflow-y: auto">
          <div v-if="sectorNpcs.length === 0" class="text-center text-grey-5 q-py-md">
            {{ $t('relationships.noSectorNpcs') }}
          </div>
          <q-list v-else separator>
            <q-item v-for="(item, idx) in sectorNpcs" :key="idx">
              <q-item-section>
                <q-item-label class="text-weight-bold">{{ item.npc.name || $t('relationships.unnamed') }}</q-item-label>
                <q-item-label caption>
                  {{ item.npc.role ? `${item.npc.role} — ` : '' }}{{ item.locationLabel }}
                </q-item-label>
              </q-item-section>
              <q-item-section side>
                <q-btn
                  outline
                  dense
                  size="sm"
                  color="primary"
                  :disable="isNpcImported(item)"
                  :label="isNpcImported(item) ? $t('relationships.alreadyImported') : $t('common.add')"
                  @click="importNpc(item)"
                />
              </q-item-section>
            </q-item>
          </q-list>
        </q-card-section>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script lang="ts">
import { computed, defineComponent, ref } from 'vue';
import { v4 as uuid } from 'uuid';
import { useQuasar } from 'quasar';

import { INPC, IRelationship } from 'src/components/models';
import { useCampaign } from 'src/store/campaign';

import { NewFaction, NewRelationship } from 'src/lib/campaign';
import { generateFaction, generateRelationship } from 'src/lib/generators';
import { deepCopy } from 'src/lib/util';
import { translateKey } from 'src/i18n';

import Faction from 'src/components/Faction.vue';
import FactionReputation from 'src/components/FactionReputation.vue';
import Relationship from 'src/components/Relationship.vue';

interface SectorNpcOption {
  sectorIndex: number;
  cellId: string;
  npcIndex: number;
  locationLabel: string;
  npc: INPC;
}

export default defineComponent({
  name: 'CampaignPage',
  components: { Faction, FactionReputation, Relationship },
  setup() {
    const campaign = useCampaign();
    const $q = useQuasar();

    const factionsOpen = ref(false);
    const relationshipsOpen = ref(false);
    const reputationOpen = ref(false);
    const showNpcImport = ref(false);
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

    const sectorNpcs = computed((): SectorNpcOption[] => {
      const out: SectorNpcOption[] = [];
      campaign.data.sectors.forEach((sec, sectorIndex) => {
        Object.values(sec.cells || {}).forEach((cell) => {
          (cell.npcs || []).forEach((npc, npcIndex) => {
            const loc = cell.name && cell.name !== cell.id ? `${sec.name} / ${cell.name}` : sec.name;
            out.push({
              sectorIndex,
              cellId: cell.id,
              npcIndex,
              locationLabel: loc,
              npc,
            });
          });
        });
      });
      return out;
    });

    const isNpcImported = (item: SectorNpcOption): boolean => {
      return relationshipsList.value.some(
        (r) =>
          (r.sourceNpcRef &&
            r.sourceNpcRef.sector === item.sectorIndex &&
            r.sourceNpcRef.cell === item.cellId &&
            r.sourceNpcRef.npcIndex === item.npcIndex) ||
          (item.npc.name.trim() !== '' && r.name.trim().toLowerCase() === item.npc.name.trim().toLowerCase())
      );
    };

    const importNpc = (item: SectorNpcOption) => {
      if (isNpcImported(item)) return;
      const track = deepCopy(item.npc.track);
      track.name = item.npc.name;
      const noteParts = [item.npc.disposition, item.npc.goal, item.npc.notes].filter((s) => s && s.trim());
      const newId = uuid();
      expandedRelationshipIds.value.add(newId);
      ensureRelationships().unshift({
        id: newId,
        name: item.npc.name,
        location: item.locationLabel,
        role: item.npc.role,
        role2: '',
        bond: Boolean(item.npc.bond),
        specialist: false,
        track,
        notes: noteParts.join(' — '),
        sourceNpcRef: {
          sector: item.sectorIndex,
          cell: item.cellId,
          npcIndex: item.npcIndex,
        },
      });
      relationshipsOpen.value = true;
      $q.notify({
        message: translateKey('relationships.importedNotify', { name: item.npc.name || translateKey('relationships.unnamed') }),
        color: 'positive',
        timeout: 1500,
      });
    };

    return {
      campaign,
      factionsOpen,
      relationshipsOpen,
      reputationOpen,
      showNpcImport,
      expandedFactionIds,
      expandedRelationshipIds,
      relationshipsList,
      sectorNpcs,
      addFaction,
      generateAndAddFaction,
      removeFaction,
      addRelationship,
      generateAndAddRelationship,
      removeRelationship,
      isNpcImported,
      importNpc,
    };
  },
});
</script>
