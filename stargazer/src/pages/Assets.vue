<template>
  <q-page padding>
    <div class="text-h4 sf-header text-center q-mb-md">{{ $t('character.assets') }}</div>

    <div class="q-gutter-y-sm">
      <q-expansion-item
        v-for="cat in categories"
        :key="cat"
        v-model="expanded[cat]"
        class="card-bg rounded-borders shadow-1 overflow-hidden"
        header-class="sf-header text-h5 bg-secondary"
      >
        <template v-slot:header>
          <q-item-section>
            <div class="row items-center q-gutter-xs">
              <span>{{ $t(`assets.categories.${cat}`) }}</span>
              <span class="text-subtitle1 text-grey-4">({{ groupedAssets[cat].length }})</span>
            </div>
          </q-item-section>
          <q-item-section side>
            <q-btn
              icon="add_circle"
              flat
              dense
              @click.stop="openAddForCategory(cat)"
              :aria-label="$t('common.add')"
            >
              <q-tooltip>{{ $t('common.add') }}</q-tooltip>
            </q-btn>
          </q-item-section>
        </template>

        <div class="q-pa-sm">
          <div v-if="groupedAssets[cat].length === 0" class="text-center text-grey-5 q-py-md">
            <div>{{ $t('assets.emptyCategory') }}</div>
            <q-btn
              class="q-mt-sm"
              outline
              dense
              size="sm"
              icon="add"
              :label="$t('common.add')"
              @click="openAddForCategory(cat)"
            />
          </div>

          <div v-else-if="$q.screen.gt.sm" class="row q-col-gutter-sm">
            <div class="col-6" v-for="entry in groupedAssets[cat]" :key="entry.asset.instanceId || `${cat}-${entry.index}`">
              <asset v-model="campaign.data.character.assets[entry.index]">
                <template v-slot:append>
                  <q-btn icon="delete" flat dense @click="removeAsset(entry.index)" v-if="config.data.edit">
                    <q-tooltip>{{ $t('character.removeAsset') }}</q-tooltip>
                  </q-btn>
                </template>
              </asset>
            </div>
          </div>

          <div v-else class="column q-gutter-y-sm">
            <asset
              v-for="entry in groupedAssets[cat]"
              :key="entry.asset.instanceId || `${cat}-${entry.index}`"
              v-model="campaign.data.character.assets[entry.index]"
            >
              <template v-slot:append>
                <q-btn icon="delete" flat dense @click="removeAsset(entry.index)" v-if="config.data.edit">
                  <q-tooltip>{{ $t('character.removeAsset') }}</q-tooltip>
                </q-btn>
              </template>
            </asset>
          </div>
        </div>
      </q-expansion-item>
    </div>

    <assets v-model="showAssetSelect" :initial-category="selectedCategory" />
  </q-page>
</template>

<script lang="ts">
import { computed, defineComponent, reactive, ref } from 'vue';

import { ISGAsset } from 'src/components/models';
import { ASSET_CATEGORIES, AssetCategoryKey, getAssetCategory } from 'src/lib/assets';
import { useCampaign } from 'src/store/campaign';
import { useConfig } from 'src/store/config';

import Asset from 'src/components/Assets/Asset.vue';
import Assets from 'src/components/Assets/Assets.vue';

interface GroupedAssetEntry {
  asset: ISGAsset;
  index: number;
}

export default defineComponent({
  name: 'AssetsPage',
  components: { Asset, Assets },
  setup() {
    const campaign = useCampaign();
    const config = useConfig();

    const showAssetSelect = ref(false);
    const selectedCategory = ref<AssetCategoryKey>('Path');

    const expanded = reactive<Record<AssetCategoryKey, boolean>>({
      'Command Vehicle': false,
      Module: false,
      'Support Vehicle': false,
      Path: false,
      Companion: false,
      Deed: false,
      Other: false,
    });

    const groupedAssets = computed((): Record<AssetCategoryKey, GroupedAssetEntry[]> => {
      const groups: Record<AssetCategoryKey, GroupedAssetEntry[]> = {
        'Command Vehicle': [],
        Module: [],
        'Support Vehicle': [],
        Path: [],
        Companion: [],
        Deed: [],
        Other: [],
      };
      campaign.data.character.assets.forEach((asset, index) => {
        const cat = getAssetCategory(asset);
        groups[cat].push({ asset, index });
      });
      return groups;
    });

    const openAddForCategory = (cat: AssetCategoryKey) => {
      selectedCategory.value = cat;
      expanded[cat] = true;
      showAssetSelect.value = true;
    };

    const removeAsset = (index: number) => {
      campaign.data.character.assets.splice(index, 1);
    };

    return {
      campaign,
      config,
      categories: ASSET_CATEGORIES,
      expanded,
      groupedAssets,
      showAssetSelect,
      selectedCategory,
      openAddForCategory,
      removeAsset,
    };
  },
});
</script>
