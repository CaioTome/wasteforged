<template>
  <q-card class="card-bg rounded-borders wf-tactical-card">
    <q-card-section class="row bg-secondary q-pa-xs items-center justify-between no-wrap">
      <div class="col-shrink">
        <div class="row items-center">
          <hexbox
            :label="$t('assets.abilityLabel', { n: index + 1 })"
            v-for="(box, index) in data.items"
            :key="index"
            v-model="data.items[index].marked"
          />
        </div>
      </div>

      <div
        class="col sf-header q-mx-xs text-center row items-center justify-center q-gutter-xs"
        :class="$q.screen.lt.sm ? 'text-subtitle1' : 'text-h5'"
      >
        <pip-icon :name="resolvedIcon" size="20px" />
        <span>{{ data.title }}</span>
        <q-btn flat dense round size="xs" icon="edit" @click="openCustomizer">
          <q-tooltip>{{ $t('assets.renameTitle') }}</q-tooltip>
        </q-btn>
        <slot name="append" v-if="config.data.edit" />
      </div>

      <div class="col-shrink sf-header q-mr-sm text-right" :class="$q.screen.lt.sm ? 'text-subtitle2' : 'text-h6'">
        {{ displayType }}
      </div>
    </q-card-section>

    <q-card-section class="q-pa-sm">
      <div class="q-mb-sm" v-if="data.subtitle" v-html="data.subtitle" />

      <q-input
        dense
        outlined
        class="q-mb-sm"
        v-if="data.input"
        :label="data.input.label"
        v-model="data.input.text"
      />

      <q-input
        v-for="(extraIn, extraIdx) in data.additionalInputs || []"
        :key="`extra-in-${extraIdx}`"
        dense
        outlined
        class="q-mb-sm"
        :label="extraIn.label"
        v-model="extraIn.text"
      />

      <div v-for="(item, index) in data.items" :key="index">
        <div v-if="item.marked">
          <div class="row q-mb-sm no-wrap items-start q-pr-sm">
            <q-separator vertical />
            <div class="col q-mx-sm text-justify asset-text">
              <strong v-if="item.name" class="text-primary pip-mono q-mr-xs">{{ item.name }}:</strong>
              <span v-html="item.text" />
            </div>
          </div>
          <q-input
            class="q-mb-sm"
            dense
            outlined
            v-if="data.items[index].input"
            :label="data.items[index].input!.label"
            v-model="data.items[index].input!.text"
          />
        </div>
      </div>

      <div class="row justify-evenly q-gutter-sm">
        <q-checkbox v-if="data.cursed != undefined" :label="$t('assets.conditions.cursed')" v-model="data.cursed" />
        <q-checkbox v-if="data.battered != undefined" :label="$t('assets.conditions.battered')" v-model="data.battered" />
        <q-checkbox v-if="data.wrecked != undefined" :label="$t('assets.conditions.wrecked')" v-model="data.wrecked" />
      </div>

      <div v-if="data.track" class="q-mt-xs">
        <div v-if="data.trackLabel" class="text-caption pip-mono text-primary q-mb-xs">
          {{ data.trackLabel }}
        </div>
        <resource-track class="col-grow" v-model="data.track" reverse variable />
      </div>
    </q-card-section>

    <!-- Pip-Boy Free Asset & Ability Customizer Modal -->
    <q-dialog v-model="showCustomizer" :maximized="$q.screen.lt.sm || $q.platform.is.mobile">
      <q-card class="card-bg" style="min-width: 340px; width: 680px; max-width: 96vw">
        <q-card-section class="bg-secondary row items-center justify-between q-py-sm">
          <div class="row items-center q-gutter-xs">
            <pip-icon :name="resolvedIcon" size="22px" />
            <div class="sf-header text-h6">{{ $t('assets.renameTitle') }}</div>
            <q-badge
              v-if="data.originalTitle && data.originalTitle !== data.title"
              outline
              color="primary"
              class="pip-mono"
            >
              {{ $t('assets.baseLabel', { name: data.originalTitle }) }}
            </q-badge>
          </div>
          <q-btn flat dense icon="close" @click="showCustomizer = false" />
        </q-card-section>

        <q-card-section class="q-gutter-y-sm scroll" style="max-height: 75vh">
          <!-- 1. Card identity -->
          <div class="row q-col-gutter-sm">
            <div class="col-12 col-sm-6">
              <q-input dense outlined v-model="data.title" :label="$t('assets.renamePlaceholder')" />
            </div>
            <div class="col-12 col-sm-6">
              <q-input dense outlined v-model="data.customTypeLabel" :label="$t('assets.customTypeLabel')" />
            </div>
            <div class="col-12">
              <q-input
                dense
                outlined
                :model-value="data.rawSubtitle || ''"
                @update:model-value="onUpdateSubtitle"
                :label="$t('assets.subtitlePlaceholder')"
              />
            </div>
            <div v-if="data.input" class="col-12 col-sm-6">
              <q-input dense outlined v-model="data.input.label" :label="$t('assets.editor.inputLabel')" />
            </div>
            <div v-if="data.track" class="col-12 col-sm-6">
              <q-input dense outlined v-model="data.trackLabel" :label="$t('assets.trackLabelPlaceholder')" />
            </div>
          </div>

          <!-- 2. FO4Icons quick picker -->
          <div class="q-pa-xs pip-frame">
            <div class="text-caption pip-mono text-primary q-mb-xs">{{ $t('assets.iconPickerLabel') }}</div>
            <div class="row q-gutter-xs items-center">
              <q-btn
                dense
                flat
                size="sm"
                :outline="!data.customIcon"
                :color="!data.customIcon ? 'primary' : 'grey-5'"
                :label="$t('assets.iconDefault')"
                class="pip-mono"
                @click="data.customIcon = undefined"
              />
              <q-btn
                v-for="ic in FO4_ICON_CHOICES"
                :key="ic.key"
                dense
                flat
                :outline="data.customIcon === ic.key"
                :color="data.customIcon === ic.key ? 'primary' : undefined"
                @click="data.customIcon = ic.key"
              >
                <pip-icon :name="ic.key" size="20px" />
                <q-tooltip>{{ ic.label }}</q-tooltip>
              </q-btn>
            </div>
          </div>

          <!-- 3. Batch replace term (1-click reskin) -->
          <div class="q-pa-sm pip-frame">
            <div class="text-caption pip-mono text-primary q-mb-xs">{{ $t('assets.batchReplaceTitle') }}</div>
            <div class="row q-col-gutter-xs items-center">
              <div class="col-12 col-sm-4">
                <q-input dense outlined v-model="batchFind" :placeholder="$t('assets.batchFindPlaceholder')" />
              </div>
              <div class="col-12 col-sm-4">
                <q-input dense outlined v-model="batchReplace" :placeholder="$t('assets.batchReplacePlaceholder')" />
              </div>
              <div class="col-12 col-sm-4">
                <q-btn
                  outline
                  dense
                  no-caps
                  color="primary"
                  icon="find_replace"
                  :label="$t('assets.batchApply')"
                  class="full-width pip-mono"
                  :disable="!batchFind.trim()"
                  @click="applyBatchReplace"
                />
              </div>
            </div>
          </div>

          <!-- 4. Individual editing for the 3 abilities -->
          <div v-for="(item, idx) in data.items" :key="`edit-ab-${idx}`" class="q-pa-sm pip-frame q-gutter-y-xs">
            <div class="row items-center justify-between">
              <div class="row items-center q-gutter-xs">
                <hexbox v-model="item.marked" :label="$t('assets.abilityLabel', { n: idx + 1 })" />
                <span class="pip-mono text-caption text-primary">
                  {{ $t('assets.abilityLabel', { n: idx + 1 }).toUpperCase() }}
                </span>
              </div>
              <q-btn
                v-if="item.originalText"
                flat
                dense
                size="xs"
                icon="restart_alt"
                color="warning"
                :label="$t('assets.restoreAbility')"
                no-caps
                @click="restoreSingleAbility(idx)"
              />
            </div>

            <q-input
              dense
              outlined
              v-model="item.name"
              :label="$t('assets.abilityNamePlaceholder', { n: idx + 1 })"
            />
            <q-input
              dense
              outlined
              autogrow
              type="textarea"
              :model-value="item.rawText || ''"
              @update:model-value="(val) => onUpdateAbilityText(idx, String(val || ''))"
              :label="$t('assets.abilityTextPlaceholder', { n: idx + 1 })"
            />
          </div>
        </q-card-section>

        <q-separator />

        <q-card-actions align="between" class="q-pa-sm">
          <div class="row q-gutter-xs">
            <q-btn
              v-if="data.dfId || data.originalTitle"
              flat
              dense
              no-caps
              color="warning"
              icon="restart_alt"
              :label="$t('assets.restoreAll')"
              @click="restoreAllOriginal"
            />
            <q-btn
              outline
              dense
              no-caps
              color="primary"
              icon="bookmark_add"
              :label="$t('assets.savePreset')"
              @click="saveToPersonalLibrary"
            />
          </div>
          <q-btn unelevated dense color="primary" text-color="dark" :label="$t('common.close')" @click="showCustomizer = false" />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-card>
</template>

<script lang="ts">
import { defineComponent, PropType, ref, watch, computed } from 'vue';
import { useQuasar } from 'quasar';
import { v4 as uuid } from 'uuid';

import { ISGAsset } from '../models';

import { useConfig } from 'src/store/config';
import { useAssets } from 'src/store/assets';

import { currentStarforged } from 'src/lib/dataforged';
import { findOriginalDFAsset, hydrateAssetOriginals, resolveAssetIcon } from 'src/lib/assets';
import { translateKey } from 'src/i18n';
import { mdToHtml } from 'src/lib/util';

import ResourceTrack from '../Tracks/ResourceTrack.vue';
import Hexbox from '../Widgets/Hexbox.vue';
import PipIcon from '../Widgets/PipIcon.vue';

const FO4_ICON_CHOICES: ReadonlyArray<{ key: string; label: string }> = [
  { key: 'fo4:stats/power-armor', label: 'Power Armor' },
  { key: 'fo4:marker/power-armor', label: 'Power Armor (Chassi)' },
  { key: 'fo4:menu/weapon', label: 'Arma' },
  { key: 'fo4:menu/helmet', label: 'Armadura / Capacete' },
  { key: 'fo4:stats/stimpak', label: 'Stimpak / Médico' },
  { key: 'fo4:stats/rad', label: 'Radiação' },
  { key: 'fo4:menu/caps', label: 'Caps / Comércio' },
  { key: 'fo4:marker/vault', label: 'Vault-Tec' },
  { key: 'fo4:marker/bos', label: 'Irmandade do Aço' },
  { key: 'fo4:marker/radio-tower', label: 'Torre de Rádio' },
  { key: 'fo4:marker/radio-signal', label: 'Sinal de Rádio' },
  { key: 'fo4:marker/settlement', label: 'Assentamento' },
  { key: 'fo4:marker/bunker', label: 'Bunker' },
  { key: 'fo4:marker/quest', label: 'Missão' },
  { key: 'fo4:marker/radiation', label: 'Perigo Radioativo' },
  { key: 'fo4:data/alert', label: 'Alerta' },
];

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export default defineComponent({
  components: { ResourceTrack, Hexbox, PipIcon },
  name: 'Asset',
  props: {
    modelValue: {
      type: Object as PropType<ISGAsset>,
      required: true,
    },
    expanded: {
      type: Boolean,
    },
  },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    const $q = useQuasar();
    const config = useConfig();
    const customAssets = useAssets();

    const data = ref(props.modelValue);
    watch(
      () => props.modelValue,
      () => (data.value = props.modelValue),
      { deep: true }
    );
    watch(
      () => data.value,
      () => emit('update:modelValue', data.value),
      { deep: true }
    );

    const showCustomizer = ref(false);
    const batchFind = ref('');
    const batchReplace = ref('');

    const openCustomizer = () => {
      hydrateAssetOriginals(data.value);
      batchFind.value = '';
      batchReplace.value = '';
      showCustomizer.value = true;
    };

    const resolvedIcon = computed((): string => resolveAssetIcon(data.value));

    const displayType = computed((): string => {
      if (data.value.customTypeLabel && data.value.customTypeLabel.trim()) {
        return data.value.customTypeLabel.trim();
      }
      if (data.value.assetTypeId) {
        const found = currentStarforged.value['Asset Types'].find((t) => t.$id === data.value.assetTypeId);
        if (found) return found.Name;
      }
      const key = `assets.types.${data.value.type}`;
      const translated = translateKey(key);
      return translated === key ? data.value.type : translated;
    });

    const onUpdateSubtitle = (val: string | number | null) => {
      const raw = String(val || '');
      data.value.rawSubtitle = raw;
      data.value.subtitle = raw.trim() ? mdToHtml(raw) : '';
    };

    const onUpdateAbilityText = (idx: number, raw: string) => {
      const item = data.value.items[idx];
      if (!item) return;
      item.rawText = raw;
      item.text = mdToHtml(raw);
    };

    const applyBatchReplace = () => {
      const find = batchFind.value.trim();
      if (!find) return;
      const replaceWith = batchReplace.value;
      const regex = new RegExp(escapeRegExp(find), 'gi');

      if (data.value.rawSubtitle) {
        data.value.rawSubtitle = data.value.rawSubtitle.replace(regex, replaceWith);
        data.value.subtitle = mdToHtml(data.value.rawSubtitle);
      }

      data.value.items.forEach((item) => {
        if (item.name) {
          item.name = item.name.replace(regex, replaceWith);
        }
        const src = item.rawText || '';
        const updated = src.replace(regex, replaceWith);
        item.rawText = updated;
        item.text = mdToHtml(updated);
      });

      $q.notify({
        message: translateKey('assets.batchAppliedNotify', { from: find, to: replaceWith }),
        color: 'positive',
        timeout: 1800,
      });
    };

    const restoreSingleAbility = (idx: number) => {
      const item = data.value.items[idx];
      if (!item) return;
      if (item.originalRawText !== undefined) {
        item.rawText = item.originalRawText;
      }
      if (item.originalText !== undefined) {
        item.text = item.originalText;
      }
      item.name = item.originalName;
      $q.notify({
        message: translateKey('assets.restoredNotify'),
        color: 'info',
        timeout: 1400,
      });
    };

    const restoreAllOriginal = () => {
      const orig = findOriginalDFAsset(data.value.dfId);
      if (orig) {
        data.value.title = orig.title;
        data.value.originalTitle = orig.title;
        data.value.customTypeLabel = undefined;
        data.value.customIcon = undefined;
        data.value.subtitle = orig.subtitle;
        data.value.rawSubtitle = orig.rawSubtitle;
        data.value.originalSubtitle = orig.originalSubtitle;
        data.value.trackLabel = orig.trackLabel;
        data.value.originalTrackLabel = orig.originalTrackLabel;
        if (data.value.input && orig.input) {
          data.value.input.label = orig.input.label;
        }
        data.value.items.forEach((item, idx) => {
          const oi = orig.items[idx];
          if (!oi) return;
          item.name = oi.name;
          item.originalName = oi.originalName;
          item.rawText = oi.rawText;
          item.originalRawText = oi.originalRawText;
          item.text = oi.text;
          item.originalText = oi.originalText;
        });
      } else {
        if (data.value.originalTitle) data.value.title = data.value.originalTitle;
        data.value.customTypeLabel = undefined;
        data.value.customIcon = undefined;
        if (data.value.originalSubtitle !== undefined) data.value.subtitle = data.value.originalSubtitle;
        if (data.value.originalTrackLabel !== undefined) data.value.trackLabel = data.value.originalTrackLabel;
        data.value.items.forEach((_, idx) => restoreSingleAbility(idx));
      }
      $q.notify({
        message: translateKey('assets.restoredNotify'),
        color: 'info',
        timeout: 1600,
      });
    };

    const saveToPersonalLibrary = async () => {
      const preset = JSON.parse(JSON.stringify(data.value)) as ISGAsset;
      preset.id = uuid();
      preset.instanceId = undefined;
      preset.dfId = undefined;
      preset.sourceTitle = 'Personalizado';
      await customAssets.save(preset);
      $q.notify({
        message: translateKey('assets.savedPresetNotify', { name: preset.title }),
        color: 'positive',
        timeout: 1800,
      });
    };

    const dExpanded = ref(props.expanded);
    return {
      data,
      displayType,
      resolvedIcon,
      dExpanded,
      config,
      showCustomizer,
      openCustomizer,
      batchFind,
      batchReplace,
      FO4_ICON_CHOICES,
      onUpdateSubtitle,
      onUpdateAbilityText,
      applyBatchReplace,
      restoreSingleAbility,
      restoreAllOriginal,
      saveToPersonalLibrary,
    };
  },
});
</script>
