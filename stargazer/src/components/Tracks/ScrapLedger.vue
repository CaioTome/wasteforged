<template>
  <div class="q-pa-sm card-bg rounded-borders wf-tactical-card">
    <div class="row items-center justify-between q-gutter-xs q-mb-sm">
      <div class="row items-center q-gutter-xs">
        <q-icon name="mdi-wrench" color="primary" size="sm" />
        <span class="text-h5 sf-header">{{ $t('character.wealth') }}</span>
        <q-badge class="wf-mono" color="secondary" text-color="white">
          Disponível: {{ totalAvailableValue }} Val.
        </q-badge>
      </div>

      <div class="row items-center q-gutter-xs">
        <q-btn-toggle
          dense
          unelevated
          no-caps
          size="xs"
          toggle-color="primary"
          v-model="detailedMode"
          :options="[
            { label: 'Lotes Detalhados', value: true },
            { label: 'Barra Abstrata', value: false },
          ]"
        />
      </div>
    </div>

    <!-- Cabeçalho Logístico -->
    <div class="row items-center justify-between q-gutter-xs q-pa-xs rounded-borders bg-dark q-mb-sm">
      <div class="row items-center q-gutter-xs">
        <span class="text-caption text-grey-4">Manutenção (Upkeep):</span>
        <q-btn flat dense round size="xs" icon="remove" @click="adjustUpkeep(-1)" :disable="ledger.upkeep <= 0" />
        <span class="text-subtitle2 text-weight-bold wf-mono">{{ ledger.upkeep }}</span>
        <q-btn flat dense round size="xs" icon="add" @click="adjustUpkeep(1)" :disable="ledger.upkeep >= 5" />
        <q-btn
          outline
          dense
          no-caps
          size="xs"
          color="warning"
          label="Pagar Upkeep"
          :disable="ledger.upkeep === 0 || totalAvailableValue < ledger.upkeep"
          @click="payUpkeep"
        />
      </div>

      <div class="row items-center q-gutter-xs">
        <q-btn
          outline
          dense
          no-caps
          size="xs"
          color="primary"
          icon="mdi-cart-arrow-down"
          :label="ledger.cappedBuyUsed ? 'Compra 1×/Estadia usada' : 'Comprar Supr. (1 Val → +1)'"
          :disable="Boolean(ledger.cappedBuyUsed) || supplyTrack.value >= supplyTrack.max || totalAvailableValue < 1"
          @click="buyOneSupply"
        />
        <q-btn
          v-if="ledger.cappedBuyUsed"
          flat
          dense
          no-caps
          size="xs"
          color="grey-4"
          icon="refresh"
          @click="ledger.cappedBuyUsed = false"
        >
          <q-tooltip>Liberar trava de 1×/Estadia</q-tooltip>
        </q-btn>
      </div>
    </div>

    <!-- Modo Detalhado (Lotes de Sucata) -->
    <div v-if="detailedMode" class="q-gutter-y-xs">
      <div v-if="ledger.entries.length === 0" class="text-caption text-grey-5 q-py-xs text-center">
        Nenhum lote de sucata registrado. Adicione achados, núcleos de fusão ou Caps abaixo.
      </div>

      <div
        v-for="(entry, idx) in ledger.entries"
        :key="entry.id"
        class="row items-center justify-between q-pa-xs rounded-borders"
        style="border: 1px solid rgba(255, 255, 255, 0.08)"
      >
        <div class="col-12 col-sm-5 row items-center q-gutter-xs no-wrap">
          <q-input
            dense
            borderless
            class="col"
            v-model="entry.name"
            placeholder="Nome do lote (ex: Caps, Núcleo)..."
          />
          <q-badge
            v-if="entry.tag"
            outline
            color="primary"
            class="cursor-pointer"
            @click="grantTagMomentum(entry)"
          >
            {{ tagLabel(entry.tag) }}
            <q-tooltip>Clique para ganhar +1 Ímpeto (Tag compatível)</q-tooltip>
          </q-badge>
        </div>

        <div class="col-12 col-sm-7 row items-center justify-end q-gutter-xs">
          <!-- Círculos de Valor 1..5 -->
          <div class="row items-center no-wrap">
            <q-btn
              v-for="n in entry.value"
              :key="`dot-${entry.id}-${n}`"
              flat
              dense
              round
              size="xs"
              :icon="n <= entry.value - entry.spent ? 'mdi-circle' : 'mdi-circle-outline'"
              :color="n <= entry.value - entry.spent ? 'primary' : 'grey-6'"
              @click="toggleCircle(entry, n)"
            />
          </div>

          <q-btn-dropdown
            flat
            dense
            no-caps
            size="xs"
            color="grey-4"
            :label="`Val ${entry.value}`"
          >
            <q-list dense>
              <q-item v-for="v in [1, 2, 3, 4, 5]" :key="v" clickable v-close-popup @click="setEntryValue(entry, v as 1|2|3|4|5)">
                <q-item-section>Valor {{ v }}</q-item-section>
              </q-item>
              <q-separator />
              <q-item clickable v-close-popup @click="entry.divisible = !entry.divisible">
                <q-item-section>{{ entry.divisible ? 'Marcar como Item Único' : 'Marcar como Divisível' }}</q-item-section>
              </q-item>
              <q-separator />
              <q-item clickable v-close-popup @click="entry.tag = undefined">
                <q-item-section>Sem Tag</q-item-section>
              </q-item>
              <q-item clickable v-close-popup @click="entry.tag = 'mecanica'">
                <q-item-section>[Mecânica]</q-item-section>
              </q-item>
              <q-item clickable v-close-popup @click="entry.tag = 'eletronica'">
                <q-item-section>[Eletrônica/Nuclear]</q-item-section>
              </q-item>
              <q-item clickable v-close-popup @click="entry.tag = 'quimica'">
                <q-item-section>[Química/Médica]</q-item-section>
              </q-item>
            </q-list>
          </q-btn-dropdown>

          <q-btn
            v-if="!entry.divisible"
            outline
            dense
            no-caps
            size="xs"
            color="amber"
            label="Liquidar (-1 passo)"
            @click="liquidateEntry(entry)"
          />

          <q-btn
            v-if="lastSpentEntryId === entry.id && entry.tag"
            unelevated
            dense
            no-caps
            size="xs"
            color="positive"
            label="+1 Ímpeto (Tag)"
            @click="grantTagMomentum(entry)"
          />

          <q-btn flat dense round size="xs" color="negative" icon="delete" @click="removeEntry(idx)" />
        </div>
      </div>

      <!-- Formulário compacto para novo lote -->
      <div class="row items-center q-gutter-xs q-pt-xs">
        <q-input
          dense
          outlined
          class="col"
          v-model="newName"
          placeholder="Novo lote (ex: Peças de Exotraje, Bolsa de Caps)..."
          @keyup.enter="addEntry"
        />
        <q-select
          dense
          outlined
          v-model="newValue"
          :options="[
            { label: 'Val 1', value: 1 },
            { label: 'Val 2', value: 2 },
            { label: 'Val 3', value: 3 },
            { label: 'Val 4', value: 4 },
            { label: 'Val 5', value: 5 },
          ]"
          map-options
          emit-value
          style="width: 82px"
        />
        <q-select
          dense
          outlined
          v-model="newTag"
          :options="[
            { label: 'Sem Tag', value: '' },
            { label: '[Mecânica]', value: 'mecanica' },
            { label: '[Eletrônica]', value: 'eletronica' },
            { label: '[Química]', value: 'quimica' },
          ]"
          map-options
          emit-value
          style="width: 120px"
        />
        <q-checkbox dense v-model="newDivisible" label="Divisível" />
        <q-btn outline dense no-caps color="primary" icon="add" label="Adicionar" @click="addEntry" />
      </div>
    </div>

    <!-- Modo Simplificado (Barra Abstrata original) -->
    <div v-else>
      <wealth-track v-model="wealthModel" />
    </div>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, PropType, ref, watch } from 'vue';
import { v4 as uuid } from 'uuid';
import { useQuasar } from 'quasar';

import { IScrapEntry, IScrapLedger, IWealthTrack, ScrapTag } from 'src/components/models';
import { useCampaign } from 'src/store/campaign';
import { NewWealthTrack } from 'src/lib/campaign';
import { getAbstractWealthValue, spendAbstractWealth } from 'src/lib/wasteforgedHelpers';
import WealthTrack from './WealthTrack.vue';

export default defineComponent({
  name: 'ScrapLedger',
  components: { WealthTrack },
  props: {
    modelValue: {
      type: Object as PropType<IScrapLedger>,
      required: true,
    },
  },
  emits: ['update:modelValue'],
  setup(props, ctx) {
    const campaign = useCampaign();
    const $q = useQuasar();

    const ledger = computed({
      get: () => props.modelValue,
      set: (val: IScrapLedger) => ctx.emit('update:modelValue', val),
    });

    const detailedMode = computed({
      get: () => ledger.value.detailedMode !== false,
      set: (val: boolean) => {
        ledger.value.detailedMode = val;
      },
    });

    const fallbackWealth = NewWealthTrack();
    watch(
      () => campaign.data.character,
      (ch) => {
        if (ch && !ch.wealth) {
          ch.wealth = NewWealthTrack();
        }
      },
      { immediate: true }
    );

    const wealthModel = computed({
      get: (): IWealthTrack => campaign.data.character.wealth || fallbackWealth,
      set: (val: IWealthTrack) => {
        campaign.data.character.wealth = val;
      },
    });

    const supplyTrack = computed(() => campaign.data.character.tracks.supply);

    const totalAvailableValue = computed(() => {
      if (!detailedMode.value) {
        return getAbstractWealthValue(wealthModel.value);
      }
      return ledger.value.entries.reduce((sum, e) => sum + Math.max(0, e.value - (e.spent || 0)), 0);
    });

    const newName = ref('');
    const newValue = ref<1 | 2 | 3 | 4 | 5>(1);
    const newTag = ref<'' | ScrapTag>('');
    const newDivisible = ref(true);
    const lastSpentEntryId = ref<string | null>(null);

    const tagLabel = (tag?: ScrapTag): string => {
      if (tag === 'mecanica') return '[Mecânica]';
      if (tag === 'eletronica') return '[Eletrônica/Nuclear]';
      if (tag === 'quimica') return '[Química/Médica]';
      return '';
    };

    const addEntry = () => {
      const name = newName.value.trim() || 'Lote de Sucata';
      ledger.value.entries.push({
        id: uuid(),
        name,
        value: newValue.value,
        spent: 0,
        divisible: newDivisible.value,
        tag: newTag.value || undefined,
      });
      newName.value = '';
    };

    const removeEntry = (idx: number) => {
      ledger.value.entries.splice(idx, 1);
    };

    const setEntryValue = (entry: IScrapEntry, val: 1 | 2 | 3 | 4 | 5) => {
      entry.value = val;
      entry.spent = Math.min(entry.spent, val);
    };

    const toggleCircle = (entry: IScrapEntry, circleNum: number) => {
      const unspent = entry.value - entry.spent;
      if (circleNum <= unspent) {
        // Item Único com Valor > 1 não pode ser gasto parcialmente sem antes liquidar
        if (!entry.divisible && entry.value > 1) {
          $q.notify({
            message: 'Item Único não pode ser gasto parcialmente. Clique em "Liquidar" para converter em sucata divisível.',
            color: 'warning',
            timeout: 2200,
          });
          return;
        }
        // Gastar este ponto
        entry.spent = Math.min(entry.value, entry.spent + 1);
        lastSpentEntryId.value = entry.id;
      } else {
        // Restaurar 1 ponto
        entry.spent = Math.max(0, entry.spent - 1);
      }
    };

    const liquidateEntry = (entry: IScrapEntry) => {
      entry.divisible = true;
      entry.value = Math.max(1, entry.value - 1) as 1 | 2 | 3 | 4 | 5;
      entry.spent = 0;
      if (!/caps|sucata/i.test(entry.name)) {
        entry.name = `${entry.name} (Liquidado)`;
      }
      $q.notify({ message: `Item liquidado para Valor ${entry.value} divisível.`, color: 'amber-8', timeout: 1500 });
    };

    const grantTagMomentum = (entry: IScrapEntry) => {
      const m = campaign.data.character.tracks.momentum;
      m.value = Math.min(m.max, m.value + 1);
      lastSpentEntryId.value = null;
      $q.notify({
        message: `+1 Ímpeto aplicado (${tagLabel(entry.tag)} compatível)!`,
        color: 'positive',
        timeout: 1500,
      });
    };

    const adjustUpkeep = (delta: number) => {
      ledger.value.upkeep = Math.max(0, Math.min(5, (ledger.value.upkeep || 0) + delta));
    };

    const spendScrapPoints = (points: number): boolean => {
      if (totalAvailableValue.value < points) return false;
      if (!detailedMode.value) {
        return spendAbstractWealth(wealthModel.value, points);
      }
      // Nunca fraciona Item Único (!entry.divisible) quando avail > rem
      let rem = points;
      const plan: Array<{ idx: number; take: number }> = [];
      for (let i = 0; i < ledger.value.entries.length && rem > 0; i++) {
        const entry = ledger.value.entries[i];
        const avail = entry.value - (entry.spent || 0);
        if (avail <= 0) continue;
        if (!entry.divisible) {
          if (avail <= rem) {
            plan.push({ idx: i, take: avail });
            rem -= avail;
          }
          continue;
        }
        const take = Math.min(avail, rem);
        plan.push({ idx: i, take });
        rem -= take;
      }
      if (rem > 0) return false;
      for (const step of plan) {
        ledger.value.entries[step.idx].spent += step.take;
      }
      return true;
    };

    const payUpkeep = () => {
      if (ledger.value.upkeep <= 0) return;
      if (!spendScrapPoints(ledger.value.upkeep)) {
        $q.notify({ message: 'Sucata disponível insuficiente para pagar o Upkeep.', color: 'negative', timeout: 1800 });
        return;
      }
      ledger.value.cappedBuyUsed = false;
      $q.notify({
        message: `Manutenção (${ledger.value.upkeep} Val.) paga e trava de compra resetada.`,
        color: 'positive',
        timeout: 1800,
      });
    };

    const buyOneSupply = () => {
      if (ledger.value.cappedBuyUsed || supplyTrack.value.value >= supplyTrack.value.max) return;
      if (!spendScrapPoints(1)) {
        $q.notify({ message: 'Precisa de 1 Valor de Sucata disponível.', color: 'negative', timeout: 1500 });
        return;
      }
      supplyTrack.value.value = Math.min(supplyTrack.value.max, supplyTrack.value.value + 1);
      ledger.value.cappedBuyUsed = true;
      $q.notify({
        message: '1 Valor de Sucata convertido em +1 Suprimento (1×/Estadia).',
        color: 'positive',
        timeout: 1800,
      });
    };

    return {
      ledger,
      detailedMode,
      wealthModel,
      supplyTrack,
      totalAvailableValue,
      newName,
      newValue,
      newTag,
      newDivisible,
      lastSpentEntryId,
      tagLabel,
      addEntry,
      removeEntry,
      setEntryValue,
      toggleCircle,
      liquidateEntry,
      grantTagMomentum,
      adjustUpkeep,
      payUpkeep,
      buyOneSupply,
    };
  },
});
</script>
