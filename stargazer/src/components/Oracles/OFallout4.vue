<template>
  <div class="q-gutter-y-sm q-pa-xs">
    <div class="row q-gutter-xs">
      <q-btn
        dense
        outline
        size="sm"
        color="primary"
        icon="mdi-compass"
        label="Lugar + Descoberta"
        @click="run('placeDiscovery', 'Lugar + Descoberta', rollFo4PlaceWithDiscovery)"
      />
      <q-btn
        dense
        outline
        size="sm"
        color="primary"
        icon="mdi-alert-octagram"
        label="Lugar + Caos"
        @click="run('placeChaos', 'Lugar + Caos', rollFo4PlaceWithChaos)"
      />
      <q-btn
        dense
        outline
        size="sm"
        color="primary"
        icon="mdi-radio-tower"
        label="Evento dos Ermos"
        @click="run('event', 'Evento dos Ermos', rollFo4WastelandEvent)"
      />
    </div>

    <div class="q-gutter-y-xs">
      <div
        v-for="entry in tables"
        :key="entry.key"
        class="row items-center justify-between q-pa-xs pip-oracle-row"
      >
        <div class="col text-caption">
          <b>{{ entry.label }}</b>
          <span class="text-grey-5"> ({{ entry.hint }})</span>
        </div>
        <div class="row items-center q-gutter-xs">
          <q-btn
            flat
            dense
            round
            size="xs"
            icon="mdi-dice-6"
            color="primary"
            @click="run(entry.key, entry.label, entry.roll)"
          />
          <q-btn
            v-if="results[entry.key]"
            flat
            dense
            round
            size="xs"
            icon="save"
            color="primary"
            @click="saveToJournal(entry.label, results[entry.key])"
          />
        </div>

        <div v-if="results[entry.key]" class="col-12 q-pt-xs">
          <div class="row items-center q-gutter-xs no-wrap">
            <img
              v-if="results[entry.key].markerUrl"
              :src="results[entry.key].markerUrl"
              alt=""
              class="pip-icon"
              style="width: 18px; height: 18px; object-fit: contain"
            />
            <span class="text-caption text-positive">
              [d100={{ results[entry.key].roll }}] {{ results[entry.key].text }}
            </span>
          </div>
          <div
            v-if="results[entry.key].chain && results[entry.key].chain.length > 0"
            class="text-caption text-grey-4 q-pl-sm"
          >
            {{ results[entry.key].chain.join(' · ') }}
          </div>
        </div>
      </div>
    </div>

    <div v-if="lastCombo" class="q-pa-xs pip-oracle-row">
      <div class="row items-center justify-between">
        <div class="row items-center q-gutter-xs no-wrap">
          <img
            v-if="lastCombo.markerUrl"
            :src="lastCombo.markerUrl"
            alt=""
            class="pip-icon"
            style="width: 20px; height: 20px; object-fit: contain"
          />
          <span class="text-caption text-weight-bold text-primary">{{ lastCombo.title }}</span>
        </div>
        <q-btn
          flat
          dense
          round
          size="xs"
          icon="save"
          color="primary"
          @click="saveToJournal(lastCombo.title, lastCombo)"
        />
      </div>
      <div class="text-caption text-positive q-mt-xs">{{ lastCombo.text }}</div>
      <div v-if="lastCombo.chain && lastCombo.chain.length > 0" class="text-caption text-grey-4">
        {{ lastCombo.chain.join(' · ') }}
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, ref } from 'vue';
import { useQuasar } from 'quasar';

import { useCampaign } from 'src/store/campaign';
import { getFo4MarkerUrl } from 'src/lib/fo4Icons';
import {
  FO4_COMMON_MISSIONS,
  FO4_LEGENDARY_ENEMIES,
  IFo4RollResult,
  rollFo4Chaos,
  rollFo4CommonEnemy,
  rollFo4Discovery,
  rollFo4HumanFaction,
  rollFo4Place,
  rollFo4PlaceWithChaos,
  rollFo4PlaceWithDiscovery,
  rollFo4Table,
  rollFo4WastelandEvent,
} from 'src/lib/fallout4Oracles';

interface IDisplayResult extends IFo4RollResult {
  title?: string;
  markerUrl?: string;
}

export default defineComponent({
  name: 'OFallout4',
  setup() {
    const campaign = useCampaign();
    const $q = useQuasar();
    const results = ref<Record<string, IDisplayResult>>({});
    const lastCombo = ref<IDisplayResult | null>(null);

    const tables: Array<{ key: string; label: string; hint: string; roll: () => IFo4RollResult }> = [
      { key: 'places', label: 'Lugares da Commonwealth', hint: 'd100 · 20', roll: rollFo4Place },
      { key: 'events', label: 'Eventos dos Ermos', hint: 'd100 · 20', roll: rollFo4WastelandEvent },
      { key: 'discovery', label: 'Fazer uma Descoberta', hint: 'd100 · 23', roll: rollFo4Discovery },
      { key: 'chaos', label: 'Enfrentar o Caos', hint: 'd100 · 23 · 25% Inim.', roll: rollFo4Chaos },
      { key: 'enemies', label: 'Inimigos Comuns', hint: 'd100 · encadeia Facção/Lend.', roll: rollFo4CommonEnemy },
      {
        key: 'legendary',
        label: 'Inimigos Lendários',
        hint: 'd100 · 10',
        roll: () => rollFo4Table(FO4_LEGENDARY_ENEMIES),
      },
      {
        key: 'factions',
        label: 'Facções Humanas',
        hint: 'd100 · Instituto disfarça',
        roll: () => rollFo4HumanFaction(true),
      },
      {
        key: 'missions',
        label: 'Missões Comuns',
        hint: 'd100 · 10',
        roll: () => rollFo4Table(FO4_COMMON_MISSIONS),
      },
    ];

    const run = (key: string, title: string, fn: () => IFo4RollResult) => {
      const res = fn();
      const markerUrl = res.markerId ? getFo4MarkerUrl(res.markerId, true) || undefined : undefined;
      const entry: IDisplayResult = { ...res, title, markerUrl };
      if (key === 'placeDiscovery' || key === 'placeChaos' || key === 'event') {
        lastCombo.value = entry;
      } else {
        results.value[key] = entry;
      }
    };

    const saveToJournal = (title: string, res: IDisplayResult) => {
      const extra = res.chain && res.chain.length > 0 ? ` (${res.chain.join(' · ')})` : '';
      campaign.appendToJournal(0, `<div class="note oracle"><b>[${title}: ${res.text}${extra}]</b>&nbsp;</div>`);
      $q.notify({ message: 'Oráculo Fallout 4 salvo no Diário.', color: 'positive', timeout: 1200 });
    };

    return {
      tables,
      results,
      lastCombo,
      run,
      saveToJournal,
      rollFo4PlaceWithDiscovery,
      rollFo4PlaceWithChaos,
      rollFo4WastelandEvent,
    };
  },
});
</script>

<style lang="scss" scoped>
.pip-oracle-row {
  background: var(--pip-bg-deep);
  border: 1px solid var(--pip-border);
}
</style>

