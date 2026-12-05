<template>
  <q-page padding>
    <i-input class="q-mb-md" :label="$t('campaign.name')" v-model="campaign.data.name" />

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
          @delete="removeRelationship(i)"
        />
      </div>
    </q-expansion-item>

    <q-separator class="q-my-sm" />

    <!-- Truths -->
    <q-expansion-item v-model="truthsOpen">
      <template v-slot:header>
        <q-item-section>
          <div class="row items-center q-gutter-xs sf-header text-h4">
            <span>{{ $t('campaign.truths') }} (13 Verdades do Ermo)</span>
          </div>
        </q-item-section>
      </template>

      <!-- 4 Predefinições Rápidas + Verdades Vivas -->
      <div class="q-pa-sm rounded-borders bg-dark q-mb-md q-gutter-y-xs">
        <div class="text-caption text-weight-bold text-grey-3">Predefinições Rápidas de Cenário:</div>
        <div class="row q-gutter-xs">
          <q-btn
            v-for="preset in truthPresets"
            :key="preset.id"
            outline
            dense
            no-caps
            size="sm"
            color="primary"
            :label="preset.label"
            @click="selectTruthPreset(preset.id)"
          />
        </div>
        <div class="row items-center q-gutter-xs q-pt-xs">
          <q-badge color="secondary" class="wf-mono">Bizarrices: {{ livingTruths.weirdnessMode }}</q-badge>
          <q-badge v-if="livingTruths.filterMutants" color="info" text-color="dark">
            Verdade 8: Sem Mutantes
          </q-badge>
          <q-badge v-if="livingTruths.nightPredatorsActive" color="deep-purple-4" text-color="dark">
            🌙 Verdade 2: Predadores Noturnos
          </q-badge>
          <q-badge v-if="livingTruths.persistentHazardActive" color="light-green-6" text-color="dark">
            ☢ Verdade 3: Ameaça Persistente
          </q-badge>
          <q-badge v-if="livingTruths.magicMode !== 'none'" color="accent" text-color="dark">
            ✨ Magia Ativa ({{ livingTruths.magicMode }})
          </q-badge>
        </div>
      </div>

      <truth
        v-for="tItem in wasteforgedTruths"
        :key="tItem.$id"
        :label="tItem.Name"
        :truthId="tItem.$id"
        :id="tItem.$id"
      />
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
import { wasteforgedTruths } from 'src/lib/dataforged';
import { TRUTH_PRESETS, TruthPresetId, applyTruthPreset, evaluateLivingTruths } from 'src/lib/livingTruths';
import { deepCopy } from 'src/lib/util';
import { translateKey } from 'src/i18n';

import Truth from 'src/components/Truth.vue';
import IInput from 'src/components/Widgets/IInput.vue';
import Faction from 'src/components/Faction.vue';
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
  components: { Truth, IInput, Faction, Relationship },
  setup() {
    const campaign = useCampaign();
    const $q = useQuasar();

    const factionsOpen = ref(false);
    const relationshipsOpen = ref(false);
    const truthsOpen = ref(false);
    const showNpcImport = ref(false);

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
      campaign.data.factions.unshift(NewFaction());
    };
    const generateAndAddFaction = () => {
      factionsOpen.value = true;
      campaign.data.factions.unshift(generateFaction());
    };
    const removeFaction = (index: number) => {
      campaign.data.factions.splice(index, 1);
    };

    const addRelationship = () => {
      relationshipsOpen.value = true;
      ensureRelationships().unshift(NewRelationship());
    };
    const generateAndAddRelationship = () => {
      relationshipsOpen.value = true;
      ensureRelationships().unshift(generateRelationship());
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
      ensureRelationships().unshift({
        id: uuid(),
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

    const livingTruths = computed(() => evaluateLivingTruths(campaign.data));

    const selectTruthPreset = (presetId: TruthPresetId) => {
      applyTruthPreset(campaign.data, presetId);
      $q.notify({ message: 'Predefinição de Verdades aplicada!', color: 'positive', timeout: 1500 });
    };

    return {
      campaign,
      factionsOpen,
      relationshipsOpen,
      truthsOpen,
      showNpcImport,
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
      wasteforgedTruths,
      truthPresets: TRUTH_PRESETS,
      livingTruths,
      selectTruthPreset,
    };
  },
});
</script>
