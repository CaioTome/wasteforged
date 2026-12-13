<template>
  <q-page padding>
    <!-- Top bar: Sector selector, Region selector, Faction control -->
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

    <!-- Sector name, Search, Options -->
    <div class="row q-gutter-sm q-mb-sm" v-if="$q.screen.gt.xs">
      <name-input kind="sector" class="col" :label="$t('sector.sectorName')" v-model="campaign.data.sectors[config.data.sector].name" />
      <i-input class="col" :label="$t('common.search')" v-model="searchText" clearable />
      <q-btn class="col-shrink" flat dense icon="mdi-cog" @click="showMapConfig = true" />
    </div>
    <div v-else>
      <div class="row q-gutter-sm q-mb-sm">
        <name-input kind="sector" class="col" :label="$t('sector.sectorName')" v-model="campaign.data.sectors[config.data.sector].name" />
        <q-btn class="col-shrink" flat dense icon="mdi-cog" @click="showMapConfig = true" />
      </div>
      <div class="row q-gutter-sm q-mb-sm">
        <i-input class="col" :label="$t('common.search')" v-model="searchText" clearable />
      </div>
    </div>

    <!-- Locations & Annotations list -->
    <div class="column q-mt-md">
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
            v-for="(annIds, cID) in sector"
            :key="cID"
            v-model="openCells[`${sID}:${cID}`]"
          >
            <template v-slot:header>
              <div class="card-bg sf-header text-h5 q-pa-none col-grow">
                {{ $t('sector.cellHeader', { label: CellLabel(campaign.data.sectors[+sID].cells[cID], cID as string).label }) }}
              </div>
            </template>

            <q-card-section class="q-px-sm q-py-xs">
              <div v-for="annId in annIds" :key="annId">
                <cell-annotation
                  v-if="findAnnotation(+sID, cID as string, annId)"
                  :model-value="findAnnotation(+sID, cID as string, annId)!"
                  :show-reorder="false"
                  @move="campaign.moveAnnotation(annId, { sector: +sID, cell: cID as string }, $event)"
                  @delete="removeAnnotationById(+sID, cID as string, annId)"
                />
              </div>
            </q-card-section>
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

import { ECellStatus, ICellAnnotation, ISearchResults, ISelectOpt } from 'src/components/models';

import { useCampaign } from 'src/store/campaign';
import { useConfig } from 'src/store/config';

import { CellLabel, hasCellContent, NewSector } from 'src/lib/sector';
import { getRegionOptions } from 'src/lib/config';

import IInput from 'src/components/Widgets/IInput.vue';
import NameInput from 'src/components/Widgets/NameInput.vue';
import HexMap from 'src/components/Sector/HexMap.vue';
import CellAnnotation from 'src/components/Sector/CellAnnotation.vue';

export default defineComponent({
  components: { IInput, NameInput, HexMap, CellAnnotation },
  name: 'Sector',
  setup() {
    const campaign = useCampaign();
    const config = useConfig();
    const { t: i18nT } = useI18n();
    const showMapConfig = ref(false);
    const regionOpts = computed(() => getRegionOptions(config.data, i18nT));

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

    const searchText = ref('');
    const matchesQuery = (s?: string): boolean => {
      const q = (searchText.value || '').trim().toLowerCase();
      if (!q) return true;
      return (s || '').toLowerCase().includes(q);
    };

    const hasActiveSearch = computed((): boolean => {
      return (searchText.value || '').trim().length > 0;
    });

    const results = computed((): ISearchResults => {
      const res: ISearchResults = {};
      campaign.data.sectors.forEach((sector, sectorI) => {
        Object.keys(sector.cells || {}).forEach((cellI) => {
          const cellObj = sector.cells[cellI];
          if (cellObj.stat !== ECellStatus.Location) return;

          const anns = Array.isArray(cellObj.annotations) ? cellObj.annotations : [];
          if (!hasActiveSearch.value) {
            if (hasCellContent(cellObj)) {
              if (!res[sectorI]) res[sectorI] = {};
              res[sectorI][cellI] = anns.map((a) => a.id);
            }
            return;
          }

          const matchedAnnIds = anns
            .filter((a) => matchesQuery(a.title) || matchesQuery(a.text))
            .map((a) => a.id);
          const customName = cellObj.name?.trim();
          const nameMatched = Boolean(customName && customName !== cellI && matchesQuery(customName));

          if (matchedAnnIds.length > 0 || nameMatched) {
            if (!res[sectorI]) res[sectorI] = {};
            res[sectorI][cellI] = matchedAnnIds.length > 0 ? matchedAnnIds : anns.map((a) => a.id);
          }
        });
      });
      return res;
    });

    const mapSearchResults = computed((): ISearchResults => {
      return hasActiveSearch.value ? results.value : ({} as ISearchResults);
    });

    const findAnnotation = (sectorIdx: number, cellId: string, annId: string): ICellAnnotation | undefined => {
      const cell = campaign.data.sectors[sectorIdx]?.cells[cellId];
      if (!cell || !Array.isArray(cell.annotations)) return undefined;
      return cell.annotations.find((a) => a.id === annId);
    };

    const removeAnnotationById = (sectorIdx: number, cellId: string, annId: string) => {
      const cell = campaign.data.sectors[sectorIdx]?.cells[cellId];
      if (!cell || !Array.isArray(cell.annotations)) return;
      const idx = cell.annotations.findIndex((a) => a.id === annId);
      if (idx >= 0) {
        campaign.removeAnnotation(sectorIdx, cellId, idx);
      }
    };

    const openSectors = ref<Record<string, boolean>>({ [String(config.data.sector)]: true });
    const openCells = ref<Record<string, boolean>>({});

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
      CellLabel,
      sectorOpts,
      addSector,
      removeSector,
      searchText,
      results,
      mapSearchResults,
      findAnnotation,
      removeAnnotationById,
      openSectors,
      openCells,
    };
  },
});
</script>
