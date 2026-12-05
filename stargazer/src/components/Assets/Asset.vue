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

      <div class="col sf-header q-mx-xs text-center row items-center justify-center q-gutter-xs" :class="$q.screen.lt.sm ? 'text-subtitle1' : 'text-h5'">
        <q-icon :name="icon.asset(data.title, false)" size="xs" />
        <span>{{ data.title }}</span>
        <q-btn
          flat
          dense
          round
          size="xs"
          icon="edit"
          @click="toggleRename"
        >
          <q-tooltip>{{ $t('assets.renameTitle') }}</q-tooltip>
        </q-btn>
        <slot name="append" v-if="config.data.edit" />
      </div>

      <div class="col-shrink sf-header q-mr-sm text-right" :class="$q.screen.lt.sm ? 'text-subtitle2' : 'text-h6'">
        {{ displayType }}
      </div>
    </q-card-section>

    <q-card-section class="q-pa-sm">
      <!-- Renomear livre na ficha -->
      <div v-if="editingName" class="q-mb-sm q-gutter-xs q-pa-xs rounded-borders bg-dark">
        <q-input dense outlined v-model="data.title" :label="$t('assets.renamePlaceholder')" />
        <q-input dense outlined v-model="data.subtitle" :label="$t('assets.subtitlePlaceholder')" />
        <div class="row justify-end">
          <q-btn flat dense size="sm" color="primary" :label="$t('common.close')" @click="editingName = false" />
        </div>
      </div>

      <div class="q-mb-sm" v-if="data.subtitle && !editingName" v-html="data.subtitle" />

      <q-input dense class="q-mb-sm" v-if="data.input" :label="data.input.label" v-model="data.input.text" />

      <!-- Controles táticos específicos de Wasteforged -->
      <div v-if="hasTacticalControls" class="row items-center q-gutter-xs q-mb-sm q-pa-xs rounded-borders bg-dark">
        <!-- Power Armor -->
        <template v-if="assetId === POWER_ARMOR_ASSET_ID">
          <q-toggle
            dense
            :model-value="data.powered !== false"
            @update:model-value="(val) => (data.powered = val)"
            :color="data.powered !== false ? 'positive' : 'grey-6'"
            :label="data.powered !== false ? 'Energizada' : 'Sem Carga (-1 Agil.)'"
          />
          <q-btn
            outline
            dense
            no-caps
            size="xs"
            color="warning"
            icon="mdi-flash"
            label="Energizar / Jetpack (-1 Supr.)"
            :disable="supplyTrack.value <= 0"
            @click="consumeTacticalSupply('Power Armor energizada / Jetpack ativado (-1 Suprimento).', true)"
          />
        </template>

        <!-- Armamento Pesado -->
        <template v-else-if="assetId === HEAVY_WEAPONS_ASSET_ID">
          <q-btn
            outline
            dense
            no-caps
            size="xs"
            color="negative"
            icon="mdi-rocket-launch"
            label="Disparar (-1 Suprimento)"
            :disable="supplyTrack.value <= 0"
            @click="consumeTacticalSupply('Armamento Pesado disparado (-1 Suprimento).')"
          />
        </template>

        <!-- Stealth Boy -->
        <template v-else-if="assetId === STEALTH_BOY_ASSET_ID">
          <q-btn
            outline
            dense
            no-caps
            size="xs"
            color="info"
            icon="mdi-incognito"
            label="Ativar (-1 Suprimento)"
            :disable="supplyTrack.value <= 0"
            @click="consumeTacticalSupply('Stealth Boy ativado (-1 Suprimento).')"
          />
          <q-checkbox
            dense
            :model-value="Boolean(data.sessionCellUsed)"
            @update:model-value="(val) => (data.sessionCellUsed = Boolean(val))"
            label="Célula Auxiliar (1×/sessão)"
          />
        </template>

        <!-- Ghoul -->
        <template v-else-if="assetId === GHOUL_ASSET_ID">
          <q-checkbox
            dense
            :model-value="Boolean(data.ghoulMetabolismUsed)"
            @update:model-value="(val) => (data.ghoulMetabolismUsed = Boolean(val))"
            label="Metabolismo usado nesta cena (1×/cena)"
          />
        </template>

        <!-- Químico do Ermo -->
        <template v-else-if="assetId === CHEMIST_ASSET_ID">
          <q-checkbox
            dense
            :model-value="Boolean(data.chemistBrewUsed)"
            @update:model-value="(val) => (data.chemistBrewUsed = Boolean(val))"
            label="Destilaria usada nesta Estadia (1×/Estadia)"
          />
        </template>

        <!-- Devoto da Contaminação -->
        <template v-else-if="assetId === DEVOUT_ASSET_ID">
          <q-badge
            :color="devoutActive ? 'light-green-6' : 'grey-7'"
            :text-color="devoutActive ? 'dark' : 'white'"
            class="text-weight-bold"
          >
            {{ devoutActive ? '☢ Abraço do Brilho ATIVO (+1 Carisma)' : 'Abraço do Brilho (requer 1X ou 5+ caixas)' }}
          </q-badge>
        </template>

        <!-- Voz do Ermo -->
        <template v-else-if="assetId === RADIO_ASSET_ID">
          <q-checkbox
            dense
            :model-value="Boolean(data.sessionSignalUsed)"
            @update:model-value="(val) => (data.sessionSignalUsed = Boolean(val))"
            label="Sinal de Socorro usado (1×/sessão)"
          />
        </template>

        <!-- Arco de Descontaminação -->
        <template v-else-if="assetId === DECON_ARCH_ASSET_ID">
          <q-btn
            outline
            dense
            no-caps
            size="xs"
            color="positive"
            icon="mdi-biohazard"
            label="Curar Contaminação na Base (+1)"
            @click="useDeconArch"
          />
        </template>
      </div>

      <div v-for="(item, index) in data.items" :key="index">
        <div v-if="item.marked">
          <div class="row q-mb-sm no-wrap items-center q-pr-sm">
            <q-separator vertical />
            <div class="col q-mx-sm text-justify asset-text" v-html="item.text" />
          </div>
          <q-input
            class="q-mb-sm"
            dense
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

      <resource-track class="col-grow q-mt-xs" v-if="data.track" v-model="data.track" reverse variable />
    </q-card-section>
  </q-card>
</template>

<script lang="ts">
import { defineComponent, PropType, ref, watch, computed } from 'vue';
import { useQuasar } from 'quasar';

import { ISGAsset } from '../models';

import { useConfig } from 'src/store/config';
import { useCampaign } from 'src/store/campaign';

import { currentStarforged } from 'src/lib/dataforged';
import { translateKey } from 'src/i18n';
import { icon } from 'src/lib/icons';
import { moveRoll } from 'src/lib/roll';
import {
  CHEMIST_ASSET_ID,
  DECON_ARCH_ASSET_ID,
  DEVOUT_ASSET_ID,
  GHOUL_ASSET_ID,
  HEAVY_WEAPONS_ASSET_ID,
  POWER_ARMOR_ASSET_ID,
  RADIO_ASSET_ID,
  STEALTH_BOY_ASSET_ID,
  applyContaminationTreatment,
  getContaminationTotalTicks,
} from 'src/lib/wasteforgedHelpers';

import ResourceTrack from '../Tracks/ResourceTrack.vue';
import Hexbox from '../Widgets/Hexbox.vue';

const TACTICAL_IDS = new Set([
  POWER_ARMOR_ASSET_ID,
  HEAVY_WEAPONS_ASSET_ID,
  STEALTH_BOY_ASSET_ID,
  GHOUL_ASSET_ID,
  CHEMIST_ASSET_ID,
  DEVOUT_ASSET_ID,
  RADIO_ASSET_ID,
  DECON_ARCH_ASSET_ID,
]);

export default defineComponent({
  components: { ResourceTrack, Hexbox },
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
    const campaign = useCampaign();
    const config = useConfig();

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

    const editingName = ref(false);
    const toggleRename = () => {
      editingName.value = !editingName.value;
    };

    const assetId = computed(() => data.value.id || data.value.dfId || '');
    const hasTacticalControls = computed(() => TACTICAL_IDS.has(assetId.value));
    const supplyTrack = computed(() => campaign.data.character.tracks.supply);

    const devoutActive = computed(() => {
      const cont = campaign.data.character.contamination;
      if (!cont) return false;
      return cont.blocks >= 1 || getContaminationTotalTicks(cont) >= 20;
    });

    const consumeTacticalSupply = (msg: string, setPowered = false) => {
      if (supplyTrack.value.value <= 0) return;
      supplyTrack.value.value -= 1;
      if (setPowered) {
        data.value.powered = true;
      }
      $q.notify({ message: msg, color: 'warning', timeout: 1800 });
    };

    const useDeconArch = () => {
      const char = campaign.data.character;
      const r = moveRoll(char.stats.wits, 1, char.tracks.momentum.value);
      if (r.result === 'Strong Hit') {
        applyContaminationTreatment(char, 2);
        $q.notify({
          message: `Arco de Descontaminação (${r.action.score} vs [${r.challenge.die1.roll}, ${r.challenge.die2.roll}]): Sucesso Forte! Tratamento ampliado aplicado.`,
          color: 'positive',
          timeout: 2400,
        });
      } else if (r.result === 'Weak Hit') {
        applyContaminationTreatment(char, 0);
        $q.notify({
          message: `Arco de Descontaminação (${r.action.score} vs [${r.challenge.die1.roll}, ${r.challenge.die2.roll}]): Sucesso Fraco (-1X ou -1 caixa).`,
          color: 'info',
          timeout: 2400,
        });
      } else {
        $q.notify({
          message: `Arco de Descontaminação (${r.action.score} vs [${r.challenge.die1.roll}, ${r.challenge.die2.roll}]): Falha — Pague o Preço.`,
          color: 'negative',
          timeout: 2400,
        });
      }
    };

    const dots = computed((): boolean[] => {
      const out: boolean[] = [];
      data.value.items.forEach((i) => {
        out.push(i.marked);
      });
      return out;
    });

    const displayType = computed((): string => {
      if (data.value.assetTypeId) {
        const found = currentStarforged.value['Asset Types'].find((t) => t.$id === data.value.assetTypeId);
        if (found) return found.Name;
      }
      const key = `assets.types.${data.value.type}`;
      const translated = translateKey(key);
      return translated === key ? data.value.type : translated;
    });

    const dExpanded = ref(props.expanded);
    return {
      data,
      displayType,
      dExpanded,
      icon,
      config,
      dots,
      editingName,
      toggleRename,
      assetId,
      hasTacticalControls,
      supplyTrack,
      devoutActive,
      consumeTacticalSupply,
      useDeconArch,
      POWER_ARMOR_ASSET_ID,
      HEAVY_WEAPONS_ASSET_ID,
      STEALTH_BOY_ASSET_ID,
      GHOUL_ASSET_ID,
      CHEMIST_ASSET_ID,
      DEVOUT_ASSET_ID,
      RADIO_ASSET_ID,
      DECON_ARCH_ASSET_ID,
    };
  },
});
</script>
