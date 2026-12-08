<template>
  <q-page padding>
    <!-- content -->
    <div class="row q-gutter-sm q-mb-md" v-if="$q.screen.gt.xs">
      <q-btn class="col-shrink" flat dense icon="add_circle" @click="addSector" />
      <q-select
        class="col"
        :label="$t('nav.sector')"
        v-model="config.data.sector"
        :options="sectorOpts"
        map-options
        emit-value
        outlined
        dense
      />
      <q-btn
        v-if="campaign.data.sectors.length > 1 && config.data.edit"
        class="col-shrink"
        flat
        dense
        icon="delete"
        @click="removeSector"
      />
      <q-select
        class="col"
        :label="$t('common.region')"
        v-model="campaign.data.sectors[config.data.sector].region"
        :options="regionOpts"
        map-options
        emit-value
        outlined
        dense
      />
      <i-input class="col" :label="$t('sector.factionControl')" v-model="campaign.data.sectors[config.data.sector].control" />
    </div>
    <div v-else>
      <div class="row q-mb-sm">
        <q-btn class="col-shrink" flat dense icon="add_circle" @click="addSector" />
        <q-select
          class="col"
          :label="$t('nav.sector')"
          v-model="config.data.sector"
          :options="sectorOpts"
          map-options
          emit-value
          outlined
          dense
        />
        <q-btn
          v-if="campaign.data.sectors.length > 1 && config.data.edit"
          class="col-shrink"
          flat
          dense
          icon="delete"
          @click="removeSector"
        />
      </div>
      <div class="row q-gutter-sm q-mb-sm">
        <q-select
          class="col"
          :label="$t('common.region')"
          v-model="campaign.data.sectors[config.data.sector].region"
          :options="regionOpts"
          map-options
          emit-value
          outlined
          dense
        />
        <i-input class="col" :label="$t('sector.factionControl')" v-model="campaign.data.sectors[config.data.sector].control" />
      </div>
    </div>

    <div class="row justify-center q-mb-sm">
      <hex-map :searchResults="mapSearchResults" />
    </div>

    <div class="row q-gutter-sm q-mb-sm" v-if="$q.screen.gt.xs">
      <name-input kind="sector" class="col" :label="$t('sector.sectorName')" v-model="campaign.data.sectors[config.data.sector].name" />
      <i-input class="col" :label="$t('common.search')" v-model="searchText" clearable />
      <q-select
        class="col"
        :label="$t('common.filters')"
        v-model="filters"
        :options="filterOpts"
        map-options
        emit-value
        multiple
        clearable
        outlined
        dense
      />
      <q-btn class="col-shrink" flat dense icon="mdi-cog" @click="showMapConfig = true" />
    </div>
    <div v-else>
      <div class="row q-gutter-sm q-mb-sm">
        <name-input kind="sector" class="col" :label="$t('sector.sectorName')" v-model="campaign.data.sectors[config.data.sector].name" />
        <q-btn class="col-shrink" flat dense icon="mdi-cog" @click="showMapConfig = true" />
      </div>
      <div class="row q-gutter-sm q-mb-sm">
        <i-input class="col" :label="$t('common.search')" v-model="searchText" clearable />
        <q-select
          class="col"
          :label="$t('common.filters')"
          v-model="filters"
          :options="filterOpts"
          map-options
          emit-value
          multiple
          clearable
          outlined
          dense
        />
      </div>
    </div>

    <div class="column q-mt-md">
      <!--Raw: {{ results }}-->
      <div v-if="results">
        <q-expansion-item
          class="q-mb-lg"
          v-for="(sector, sID) in results"
          :key="sID"
          v-model="openSectors[String(sID)]"
        >
          <template v-slot:header>
            <div class="text-h4 sf-header col-grow">
              {{ $t('sector.sectorHeader', { name: campaign.data.sectors[+sID].name }) }}
            </div>
          </template>

          <i-input class="q-mb-sm" :label="$t('sector.sectorNotes')" v-model="campaign.data.sectors[+sID].notes" autogrow />

          <q-expansion-item
            class="q-mb-md card-bg rounded-borders"
            flat
            v-for="(cell, cID) in sector"
            :key="cID"
            v-model="openCells[`${sID}:${cID}`]"
          >
            <template v-slot:header>
              <div class="card-bg sf-header text-h5 q-pa-none col-grow">
                {{ $t('sector.cellHeader', { label: CellLabel(campaign.data.sectors[+sID].cells[cID], cID as string).label }) }}
              </div>
            </template>

            <div class="q-pt-xs" />
            <q-card-section class="q-px-xs q-py-none" v-for="(itemIDs, oType) in cell" :key="oType">
              <div v-for="oID in itemIDs" :key="oID">
                <div v-if="oType === ESectorOpts.Settlements">
                  <s-settlement
                    v-model="campaign.data.sectors[+sID].cells[cID][oType][+oID]"
                    :region="sectorRegion(+sID)"
                    @delete="campaign.removeObject(ESectorOpts.Settlements, sID, cID as string, oID)"
                  />
                </div>

                <div v-if="oType === ESectorOpts.NPCs">
                  <s-NPC
                    v-model="campaign.data.sectors[+sID].cells[cID][oType][+oID]"
                    :sector-id="+sID"
                    :cell-id="cID as string"
                    :npc-index="+oID"
                    @delete="campaign.removeObject(ESectorOpts.NPCs, sID, cID as string, oID)"
                  />
                </div>

                <div v-if="oType === ESectorOpts.Stars">
                  <s-star
                    v-model="campaign.data.sectors[+sID].cells[cID][oType][+oID]"
                    @delete="campaign.removeObject(ESectorOpts.Stars, sID, cID as string, oID)"
                  />
                </div>

                <div v-if="oType === ESectorOpts.Planets">
                  <s-planet
                    v-model="campaign.data.sectors[+sID].cells[cID][oType][+oID]"
                    :region="sectorRegion(+sID)"
                    @delete="campaign.removeObject(ESectorOpts.Planets, sID, cID as string, oID)"
                  />
                </div>

                <div v-if="oType === ESectorOpts.Ships">
                  <s-starship
                    v-model="campaign.data.sectors[+sID].cells[cID][oType][+oID]"
                    :region="sectorRegion(+sID)"
                    @delete="campaign.removeObject(ESectorOpts.Ships, sID, cID as string, oID)"
                  />
                </div>

                <div v-if="oType === ESectorOpts.Derelicts">
                  <s-derelict
                    v-model="campaign.data.sectors[+sID].cells[cID][oType][+oID]"
                    @delete="campaign.removeObject(ESectorOpts.Derelicts, sID, cID as string, oID)"
                  />
                </div>

                <div v-if="oType === ESectorOpts.Vaults">
                  <s-vault
                    v-model="campaign.data.sectors[+sID].cells[cID][oType][+oID]"
                    @delete="campaign.removeObject(ESectorOpts.Vaults, sID, cID as string, oID)"
                  />
                </div>

                <div v-if="oType === ESectorOpts.Creatures">
                  <s-creature
                    v-model="campaign.data.sectors[+sID].cells[cID][oType][+oID]"
                    @delete="campaign.removeObject(ESectorOpts.Creatures, sID, cID as string, oID)"
                  />
                </div>

                <div v-if="oType === ESectorOpts.Sightings">
                  <s-sighting
                    v-model="campaign.data.sectors[+sID].cells[cID][oType][+oID]"
                    :region="sectorRegion(+sID)"
                    @delete="campaign.removeObject(ESectorOpts.Sightings, sID, cID as string, oID)"
                  />
                </div>
              </div>
            </q-card-section>
            <q-separator style="opacity: 0; padding: 0; margin: 0" size="1px" />
          </q-expansion-item>
        </q-expansion-item>
      </div>
    </div>

    <q-dialog v-model="showMapConfig" :maximized="$q.screen.lt.sm || $q.platform.is.mobile">
      <q-card>
        <q-card-section class="card-bg row justify-between items-center text-h5 sf-header">
          <div class="sf-header col-grow">{{ $t('common.options') }}</div>
          <q-btn class="col-shrink" flat dense icon="close" @click="showMapConfig = false" />
        </q-card-section>

        <q-card-section class="column q-gutter-xs">
          <q-toggle :label="$t('sector.topoGrid')" v-model="config.data.map.topoGrid" />
          <q-toggle :label="$t('sector.animations')" v-model="config.data.map.animations" />
          <q-toggle :label="$t('sector.showLabels')" v-model="config.data.map.showLabels" />
        </q-card-section>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script lang="ts">
import { defineComponent, computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';

import {
  ERegion,
  ECellStatus,
  ESectorOpts,
  ICreature,
  IDerelict,
  INPC,
  IPlanet,
  ISelectOpt,
  ISettlement,
  IStar,
  IStarship,
  IVault,
  ISearchResults,
  ISighting,
} from 'src/components/models';

import { useCampaign } from 'src/store/campaign';
import { useConfig } from 'src/store/config';

import { NewSector, CellLabel } from 'src/lib/sector';
import { getRegionOptions, resolveBaseRegion } from 'src/lib/config';
import { enumOptions, translateKey } from 'src/i18n';

import IInput from 'src/components/Widgets/IInput.vue';
import NameInput from 'src/components/Widgets/NameInput.vue';
import SSettlement from 'src/components/Sector/SSettlement.vue';
import SNPC from 'src/components/Sector/SNPC.vue';
import SStar from 'src/components/Sector/SStar.vue';
import SPlanet from 'src/components/Sector/SPlanet.vue';
import SStarship from 'src/components/Sector/SStarship.vue';
import SDerelict from 'src/components/Sector/SDerelict.vue';
import SVault from 'src/components/Sector/SVault.vue';
import SCreature from 'src/components/Sector/SCreature.vue';
import SSighting from 'src/components/Sector/SSighting.vue';
import HexMap from 'src/components/Sector/HexMap.vue';

export default defineComponent({
  components: { IInput, NameInput, HexMap, SSettlement, SNPC, SStar, SPlanet, SStarship, SDerelict, SCreature, SVault, SSighting },
  name: 'Sector',
  setup() {
    const campaign = useCampaign();
    const config = useConfig();
    const { t: i18nT } = useI18n();
    const showMapConfig = ref(false);
    const regionOpts = computed(() => getRegionOptions(config.data, i18nT));
    const sectorRegion = (sectorIdx: number) =>
      resolveBaseRegion(config.data, campaign.data.sectors[sectorIdx]?.region || ERegion.Terminus);
    const filterOpts = computed(() => enumOptions(Object.values(ESectorOpts), 'enums.sectorOpts'));

    const sectorOpts = computed(() => {
      const out: ISelectOpt[] = [];
      campaign.data.sectors.forEach((s, i) => {
        out.push({
          label: s.name,
          value: i,
        });
      });
      return out;
    });

    const addSector = () => {
      campaign.data.sectors.push(NewSector());
      config.data.sector = campaign.data.sectors.length - 1;
    };
    const removeSector = () => {
      const d = config.data.sector;
      config.data.sector = 0;
      campaign.data.sectors.splice(d, 1);
    };

    // Search stuff
    const searchText = ref('');
    const filters = ref([] as ESectorOpts[]);
    const applyFilters = computed((): boolean => {
      return filters.value != null && filters.value.length > 0;
    });

    const t = (s: string): boolean => {
      if (!searchText.value) return true;
      return (s || '').toLowerCase().includes(searchText.value.toLowerCase());
    };

    const results = computed((): ISearchResults => {
      const res = {} as ISearchResults;
      const ensureData = (sector: number, cell: string, oType: string) => {
        if (!res[sector]) res[sector] = {};
        if (!res[sector][cell]) res[sector][cell] = {};
        if (!res[sector][cell][oType]) res[sector][cell][oType] = [];
      };

      // Construct results
      campaign.data.sectors.forEach((sector, sectorI) => {
        Object.keys(sector.cells).forEach((cellI) => {
          const cellObj = sector.cells[cellI];
          if (cellObj.stat !== ECellStatus.Location) return;

          let matchedAny = false;
          Object.values(ESectorOpts).forEach((oType) => {
            for (let i = 0; i < cellObj[oType].length; i++) {
              switch (oType) {
                case ESectorOpts.Stars:
                  if (show.star(cellObj[oType][i])) {
                    ensureData(sectorI, cellI, oType);
                    res[sectorI][cellI][oType].push(i);
                    matchedAny = true;
                  }
                  break;

                case ESectorOpts.Planets:
                  if (show.planet(cellObj[oType][i])) {
                    ensureData(sectorI, cellI, oType);
                    res[sectorI][cellI][oType].push(i);
                    matchedAny = true;
                  }
                  break;

                case ESectorOpts.Settlements:
                  if (show.settlement(cellObj[oType][i])) {
                    ensureData(sectorI, cellI, oType);
                    res[sectorI][cellI][oType].push(i);
                    matchedAny = true;
                  }
                  break;

                case ESectorOpts.Ships:
                  if (show.ship(cellObj[oType][i])) {
                    ensureData(sectorI, cellI, oType);
                    res[sectorI][cellI][oType].push(i);
                    matchedAny = true;
                  }
                  break;

                case ESectorOpts.NPCs:
                  if (show.npc(cellObj[oType][i])) {
                    ensureData(sectorI, cellI, oType);
                    res[sectorI][cellI][oType].push(i);
                    matchedAny = true;
                  }
                  break;

                case ESectorOpts.Creatures:
                  if (show.creature(cellObj[oType][i])) {
                    ensureData(sectorI, cellI, oType);
                    res[sectorI][cellI][oType].push(i);
                    matchedAny = true;
                  }
                  break;

                case ESectorOpts.Derelicts:
                  if (show.derelict(cellObj[oType][i])) {
                    ensureData(sectorI, cellI, oType);
                    res[sectorI][cellI][oType].push(i);
                    matchedAny = true;
                  }
                  break;

                case ESectorOpts.Vaults:
                  if (show.vault(cellObj[oType][i])) {
                    ensureData(sectorI, cellI, oType);
                    res[sectorI][cellI][oType].push(i);
                    matchedAny = true;
                  }
                  break;

                case ESectorOpts.Sightings:
                  if (show.sighting(cellObj[oType][i])) {
                    ensureData(sectorI, cellI, oType);
                    res[sectorI][cellI][oType].push(i);
                    matchedAny = true;
                  }
                  break;

                default:
                  break;
              }
            }
          });

          // B10: include named Location cells or cells with mission hooks / custom FO4 markers
          if (!matchedAny && !applyFilters.value) {
            const hasHooks = Array.isArray(cellObj.hooks) && cellObj.hooks.length > 0;
            const hasMarkerOrName = Boolean(cellObj.markerId) || (Boolean(cellObj.name?.trim()) && cellObj.name !== cellI);
            const hookMatch = hasHooks && cellObj.hooks?.some((hk) => t(hk.title) || t(hk.description));
            const nameMatch = hasMarkerOrName && t(cellObj.name || '');
            if (hookMatch || nameMatch) {
              if (!res[sectorI]) res[sectorI] = {};
              if (!res[sectorI][cellI]) res[sectorI][cellI] = {};
            }
          }
        });
      });

      return res;
    });

    const hasActiveSearch = computed((): boolean => {
      return (searchText.value || '').trim().length > 0 || applyFilters.value;
    });

    const mapSearchResults = computed((): ISearchResults => {
      return hasActiveSearch.value ? results.value : ({} as ISearchResults);
    });

    const openSectors = ref<Record<string, boolean>>({ [String(config.data.sector)]: true });
    const openCells = ref<Record<string, boolean>>({});

    const show = {
      star: (o: IStar): boolean => {
        if (applyFilters.value && !filters.value.includes(ESectorOpts.Stars)) return false;
        return t(o.name) || t(o.description);
      },
      planet: (o: IPlanet): boolean => {
        if (applyFilters.value && !filters.value.includes(ESectorOpts.Planets)) return false;
        return (
          t(o.name) ||
          t(o.type) ||
          (o.type ? t(translateKey(`enums.planetClass.${o.type}`)) : false) ||
          t(o.description) ||
          t(o.notes)
        );
      },
      settlement: (o: ISettlement): boolean => {
        if (applyFilters.value && !filters.value.includes(ESectorOpts.Settlements)) return false;
        return t(o.name) || t(o.notes);
      },
      ship: (o: IStarship): boolean => {
        if (applyFilters.value && !filters.value.includes(ESectorOpts.Ships)) return false;
        return t(o.name) || t(o.notes);
      },
      npc: (o: INPC): boolean => {
        if (applyFilters.value && !filters.value.includes(ESectorOpts.NPCs)) return false;
        return ((t('bond') || t(translateKey('sector.bondKeyword'))) && o.bond) || t(o.name) || t(o.role) || t(o.notes);
      },
      creature: (o: ICreature): boolean => {
        if (applyFilters.value && !filters.value.includes(ESectorOpts.Creatures)) return false;
        return (
          t(o.name) ||
          t(o.environment) ||
          (o.environment ? t(translateKey(`enums.env.${o.environment}`)) : false) ||
          t(o.notes)
        );
      },
      derelict: (o: IDerelict): boolean => {
        if (applyFilters.value && !filters.value.includes(ESectorOpts.Derelicts)) return false;
        return (
          t(o.name) ||
          t(o.type) ||
          (o.type ? t(translateKey(`enums.derelictType.${o.type}`)) : false) ||
          t(o.notes)
        );
      },
      vault: (o: IVault): boolean => {
        if (applyFilters.value && !filters.value.includes(ESectorOpts.Vaults)) return false;
        return t(o.name) || t(o.notes);
      },
      sighting: (o: ISighting): boolean => {
        if (applyFilters.value && !filters.value.includes(ESectorOpts.Sightings)) return false;
        return t(o.name) || t(o.notes);
      },
    };

    const matchedCellsKey = computed((): string => {
      if (!hasActiveSearch.value) return 'INACTIVE';
      const keys: string[] = [];
      Object.keys(results.value).forEach((sID) => {
        const sector = results.value[+sID];
        if (!sector) return;
        Object.keys(sector).forEach((cID) => {
          keys.push(`${sID}:${cID}`);
        });
      });
      keys.sort();
      return `ACTIVE:${keys.join('|')}`;
    });

    watch(
      () => config.data.sector,
      (idx) => {
        openSectors.value[String(idx)] = true;
      }
    );
    watch(matchedCellsKey, () => {
      if (!hasActiveSearch.value) {
        openCells.value = {};
        return;
      }
      const nextCells: Record<string, boolean> = {};
      Object.keys(results.value).forEach((sID) => {
        openSectors.value[sID] = true;
        const sector = results.value[+sID];
        if (!sector) return;
        Object.keys(sector).forEach((cID) => {
          nextCells[`${sID}:${cID}`] = true;
        });
      });
      openCells.value = nextCells;
    });

    return {
      campaign,
      config,
      showMapConfig,
      regionOpts,
      sectorRegion,
      filterOpts,
      ERegion,
      ECellStatus,
      CellLabel,

      sectorOpts,
      addSector,
      removeSector,

      searchText,
      filters,
      applyFilters,
      ESectorOpts,
      results,
      mapSearchResults,
      openSectors,
      openCells,
    };
  },
});
</script>
