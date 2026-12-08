<template>
  <q-dialog
    :model-value="modelValue"
    @update:model-value="(val) => $emit('update:modelValue', Boolean(val))"
    :maximized="$q.screen.lt.sm"
  >
    <q-card class="card-bg wf-tactical-card" style="width: 680px; max-width: 96vw">
      <q-card-section class="bg-secondary row items-center justify-between q-py-sm">
        <div class="row items-center q-gutter-xs">
          <q-icon name="mdi-campfire" color="primary" size="sm" />
          <div class="text-h5 sf-header">Estadiar no Enclave</div>
        </div>
        <q-btn flat dense icon="close" @click="$emit('update:modelValue', false)" />
      </q-card-section>

      <q-card-section class="q-gutter-y-md scroll" style="max-height: 78vh">
        <!-- Passo 1: Manutenção & Travas -->
        <div class="q-pa-sm rounded-borders bg-dark q-gutter-y-xs">
          <div class="row items-center justify-between">
            <div class="text-subtitle2 text-weight-bold">1. Manutenção (Upkeep) &amp; Travas 1×/Estadia</div>
            <q-badge color="secondary" class="wf-mono">
              Upkeep: {{ ledger.upkeep }} | Sucata disp.: {{ availableScrap }} Val.
            </q-badge>
          </div>
          <div class="row items-center justify-between q-gutter-xs">
            <div class="row items-center q-gutter-xs">
              <q-btn
                outline
                dense
                no-caps
                size="sm"
                color="warning"
                icon="mdi-wrench"
                :label="upkeepPaid ? 'Manutenção Paga & Travas Resetadas' : `Pagar Upkeep (${ledger.upkeep} Val.) e Resetar Travas`"
                :disable="upkeepPaid || (ledger.upkeep > 0 && availableScrap < ledger.upkeep)"
                @click="payUpkeepAndReset"
              />
              <q-btn
                v-if="!ledger.cappedBuyUsed && ledger.upkeep === 0"
                flat
                dense
                no-caps
                size="sm"
                color="grey-4"
                label="Sem Upkeep (Resetar Travas)"
                @click="payUpkeepAndReset"
              />
            </div>

            <q-btn
              outline
              dense
              no-caps
              size="sm"
              color="primary"
              icon="mdi-cart-arrow-down"
              :label="ledger.cappedBuyUsed ? 'Compra 1×/Estadia usada' : 'Comprar +1 Supr. (1 Val.)'"
              :disable="Boolean(ledger.cappedBuyUsed) || supplyTrack.value >= supplyTrack.max || availableScrap < 1"
              @click="buyCappedSupply"
            />
          </div>
        </div>

        <!-- Passo 2: Rolar Estadiar (+Coração) -->
        <div class="q-pa-sm rounded-borders bg-dark q-gutter-y-xs">
          <div class="row items-center justify-between">
            <div class="text-subtitle2 text-weight-bold">2. Rolar Estadiar (+Coração)</div>
            <q-badge color="primary" text-color="dark" class="wf-mono">Coração: +{{ heartStat }}</q-badge>
          </div>

          <div class="row items-center justify-between q-gutter-xs">
            <div class="row items-center q-gutter-xs">
              <q-checkbox
                v-if="hasSettlementLeader"
                dense
                v-model="inOwnEnclave"
                label="No próprio Enclave (+1)"
              />
              <q-input
                dense
                outlined
                type="number"
                v-model.number="adds"
                label="Bônus"
                style="width: 82px"
              />
            </div>
            <q-btn
              unelevated
              no-caps
              color="primary"
              text-color="dark"
              icon="mdi-dice-6"
              label="Rolar Estadiar"
              @click="rollSojourn"
            />
          </div>

          <div v-if="rollOutcome" class="q-mt-xs q-pa-xs rounded-borders" style="background: rgba(255,255,255,0.05)">
            <div class="row items-center justify-between">
              <span class="text-subtitle2 text-weight-bold" :class="outcomeClass">{{ rollSummary }}</span>
              <q-badge v-if="recoveriesLeft > 0" color="positive" text-color="dark" class="wf-mono">
                Escolhas restantes: {{ recoveriesLeft }}
              </q-badge>
            </div>
            <div v-if="rollOutcome === 'Miss'" class="row items-center q-gutter-xs q-mt-xs">
              <q-btn
                outline
                dense
                no-caps
                size="sm"
                color="warning"
                label="Aceitar Exigência do Enclave (Assumir Propósito → 2 recuperações)"
                @click="acceptEnclaveDemand"
              />
            </div>
          </div>
        </div>

        <!-- Passo 3: Movimentos de Recuperação -->
        <div class="q-pa-sm rounded-borders bg-dark q-gutter-y-xs">
          <div class="row items-center justify-between">
            <div class="text-subtitle2 text-weight-bold">3. Aplicar Movimentos de Recuperação (Sucesso Forte Automático)</div>
            <span class="text-caption text-grey-4">Pode repetir a mesma escolha</span>
          </div>

          <div class="row q-gutter-xs">
            <q-btn
              outline
              dense
              no-caps
              size="sm"
              color="positive"
              icon="mdi-heart-plus"
              label="Curar Ferimentos (+3 Saúde / limpa Ferido)"
              :disable="recoveriesLeft <= 0"
              @click="applyRecovery('healHealth')"
            />
            <q-btn
              outline
              dense
              no-caps
              size="sm"
              color="light-green-5"
              icon="mdi-radioactive"
              label="Curar Contaminação (-1X ou -1 caixa)"
              :disable="recoveriesLeft <= 0"
              @click="applyRecovery('healContamination')"
            />
            <q-btn
              outline
              dense
              no-caps
              size="sm"
              color="info"
              icon="mdi-campfire"
              label="Reconfortar (+3 Espírito / limpa Abalado)"
              :disable="recoveriesLeft <= 0"
              @click="applyRecovery('hearten')"
            />
            <q-btn
              outline
              dense
              no-caps
              size="sm"
              color="amber"
              icon="mdi-tools"
              label="Reparar (+7 pts em Veículo/Armadura)"
              :disable="recoveriesLeft <= 0"
              @click="applyRecovery('repair')"
            />
            <q-btn
              outline
              dense
              no-caps
              size="sm"
              color="primary"
              icon="mdi-package-up"
              label="Reabastecer (+2 Supr. / limpa Despreparado)"
              :disable="recoveriesLeft <= 0"
              @click="applyRecovery('resupply')"
            />
          </div>

          <div v-if="appliedLog.length > 0" class="text-caption text-grey-3 q-pt-xs">
            <div v-for="(line, i) in appliedLog" :key="i">• {{ line }}</div>
          </div>
        </div>

        <!-- Passo 4: Relógios de Campanha (Opcional) -->
        <div v-if="activeClocks.length > 0" class="q-pa-sm rounded-borders bg-dark q-gutter-y-xs">
          <div class="text-subtitle2 text-weight-bold">4. Avançar Relógios de Campanha (Opcional ao passar dias)</div>
          <div class="row q-gutter-xs">
            <q-btn
              v-for="clk in activeClocks"
              :key="clk.id"
              outline
              dense
              no-caps
              size="xs"
              color="warning"
              icon="mdi-clock-plus-outline"
              :label="`${clk.name || 'Relógio'} (${clk.filled}/${clk.segments}) +1`"
              @click="advanceClock(clk.id)"
            />
          </div>
        </div>
      </q-card-section>

      <q-card-actions align="right" class="bg-dark">
        <q-btn flat label="Fechar" @click="$emit('update:modelValue', false)" />
        <q-btn
          unelevated
          color="primary"
          text-color="dark"
          icon="mdi-notebook-plus"
          label="Registrar Estadia no Diário"
          @click="logToJournal"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script lang="ts">
import { computed, defineComponent, ref, watch } from 'vue';
import { useQuasar } from 'quasar';

import { useCampaign } from 'src/store/campaign';
import { getAssetCategory } from 'src/lib/assets';
import { moveRoll } from 'src/lib/roll';
import { NewProgressTrack, recalculateMomentumLimits } from 'src/lib/tracks';
import {
  CHEMIST_ASSET_ID,
  GHOUL_ASSET_ID,
  NewScrapLedger,
  applyContaminationTreatment,
  findCharacterAsset,
  getAbstractWealthValue,
  getEffectiveMaxHealth,
  spendAbstractWealth,
} from 'src/lib/wasteforgedHelpers';

export default defineComponent({
  name: 'SojournModal',
  props: {
    modelValue: { type: Boolean, default: false },
  },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    const campaign = useCampaign();
    const $q = useQuasar();

    const adds = ref(0);
    const inOwnEnclave = ref(false);
    const upkeepPaid = ref(false);
    const rollOutcome = ref<'Strong Hit' | 'Weak Hit' | 'Miss' | ''>('');
    const rollSummary = ref('');
    const recoveriesLeft = ref(0);
    const appliedLog = ref<string[]>([]);

    watch(
      () => props.modelValue,
      (open) => {
        if (open) {
          adds.value = 0;
          inOwnEnclave.value = false;
          upkeepPaid.value = false;
          rollOutcome.value = '';
          rollSummary.value = '';
          recoveriesLeft.value = 0;
          appliedLog.value = [];
        }
      }
    );

    const fallbackLedger = NewScrapLedger();
    watch(
      () => campaign.data.character,
      (ch) => {
        if (ch && !ch.scrapLedger) {
          ch.scrapLedger = NewScrapLedger();
        }
      },
      { immediate: true }
    );

    const ledger = computed(() => campaign.data.character.scrapLedger || fallbackLedger);

    const availableScrap = computed(() => {
      if (ledger.value.detailedMode === false) {
        return getAbstractWealthValue(campaign.data.character.wealth);
      }
      return ledger.value.entries.reduce((sum, e) => sum + Math.max(0, e.value - (e.spent || 0)), 0);
    });

    const supplyTrack = computed(() => campaign.data.character.tracks.supply);
    const heartStat = computed(() => campaign.data.character.stats.heart);

    const hasSettlementLeader = computed(() =>
      Boolean(findCharacterAsset(campaign.data.character, 'wasteforged-deed-lider-de-assentamento'))
    );

    const activeClocks = computed(() =>
      (campaign.data.character.clocks || []).filter((c) => !c.complete && c.filled < c.segments)
    );

    const outcomeClass = computed(() => {
      if (rollOutcome.value === 'Strong Hit') return 'text-positive';
      if (rollOutcome.value === 'Weak Hit') return 'text-warning';
      return 'text-negative';
    });

    const spendScrap = (points: number): boolean => {
      if (availableScrap.value < points) return false;
      if (ledger.value.detailedMode === false) {
        return spendAbstractWealth(campaign.data.character.wealth, points);
      }
      // Verifica se há pontos gastáveis sem fracionar Itens Únicos (!divisible)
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

    const payUpkeepAndReset = () => {
      const cost = ledger.value.upkeep || 0;
      if (cost > 0 && !spendScrap(cost)) {
        $q.notify({ message: 'Sucata insuficiente para pagar Upkeep.', color: 'negative', timeout: 1600 });
        return;
      }
      ledger.value.cappedBuyUsed = false;
      const chemist = findCharacterAsset(campaign.data.character, CHEMIST_ASSET_ID);
      if (chemist) chemist.chemistBrewUsed = false;
      const ghoul = findCharacterAsset(campaign.data.character, GHOUL_ASSET_ID);
      if (ghoul) ghoul.ghoulMetabolismUsed = false;

      upkeepPaid.value = true;
      appliedLog.value.push(`Manutenção paga (${cost} Val.) e travas de Estadia/cena resetadas.`);
    };

    const buyCappedSupply = () => {
      if (ledger.value.cappedBuyUsed || supplyTrack.value.value >= supplyTrack.value.max) return;
      if (!spendScrap(1)) return;
      supplyTrack.value.value = Math.min(supplyTrack.value.max, supplyTrack.value.value + 1);
      ledger.value.cappedBuyUsed = true;
      appliedLog.value.push('Comprado +1 Suprimento por 1 Valor (1×/Estadia).');
    };

    const rollSojourn = () => {
      const char = campaign.data.character;
      const bonus = (Number(adds.value) || 0) + (hasSettlementLeader.value && inOwnEnclave.value ? 1 : 0);
      const r = moveRoll(char.stats.heart, bonus, char.tracks.momentum.value);
      rollOutcome.value = r.result as 'Strong Hit' | 'Weak Hit' | 'Miss';
      const label =
        r.result === 'Strong Hit' ? 'Sucesso Forte (2 recuperações)' : r.result === 'Weak Hit' ? 'Sucesso Fraco (1 recuperação)' : 'Falha (Pagar o Preço ou Exigência)';
      rollSummary.value = `${r.action.score} vs [${r.challenge.die1.roll}, ${r.challenge.die2.roll}] → ${label}`;
      recoveriesLeft.value = r.result === 'Strong Hit' ? 2 : r.result === 'Weak Hit' ? 1 : 0;
    };

    const acceptEnclaveDemand = () => {
      const vow = NewProgressTrack('Exigência do Enclave');
      vow.difficulty = 2;
      campaign.data.character.vows.push(vow);
      recoveriesLeft.value = 2;
      rollOutcome.value = 'Strong Hit';
      appliedLog.value.push('Propósito criado: Exigência do Enclave (+2 recuperações liberadas).');
    };

    const clearImpact = (name: string): boolean => {
      for (const set of Object.values(campaign.data.character.impacts)) {
        const found = set.find((i) => i.name === name && i.marked);
        if (found) {
          found.marked = false;
          recalculateMomentumLimits(campaign.data.character);
          return true;
        }
      }
      return false;
    };

    const REPAIRABLE_CATEGORIES = new Set(['Command Vehicle', 'Support Vehicle', 'Module']);

    const applyRecovery = (kind: 'healHealth' | 'healContamination' | 'hearten' | 'repair' | 'resupply') => {
      if (recoveriesLeft.value <= 0) return;
      const char = campaign.data.character;
      recoveriesLeft.value -= 1;

      if (kind === 'healHealth') {
        const cleared = clearImpact('Wounded');
        const maxH = getEffectiveMaxHealth(char);
        const gain = cleared ? 2 : 3;
        char.tracks.health.value = Math.min(maxH, char.tracks.health.value + gain);
        appliedLog.value.push(
          cleared ? `Curar: removeu Ferido e recuperou +2 Saúde (Saúde: ${char.tracks.health.value}).` : `Curar: +3 Saúde (Saúde: ${char.tracks.health.value}).`
        );
      } else if (kind === 'healContamination') {
        const res = applyContaminationTreatment(char, 0);
        appliedLog.value.push(
          `Curar Contaminação: ${res.removedBlocks > 0 ? '-1 Bloqueio X' : `-${res.removedTicks} marcas`} (sem zerar restante).`
        );
      } else if (kind === 'hearten') {
        const cleared = clearImpact('Shaken');
        const gain = (cleared ? 1 : 2) + 1; // +1 bônus de Estadiar
        char.tracks.spirit.value = Math.min(char.tracks.spirit.max, char.tracks.spirit.value + gain);
        appliedLog.value.push(
          cleared ? `Reconfortar (Estadiar): removeu Abalado e +${gain} Espírito.` : `Reconfortar (Estadiar): +${gain} Espírito.`
        );
      } else if (kind === 'repair') {
        let pts = 7;
        for (const asset of char.assets) {
          if (pts <= 0) break;
          if (!REPAIRABLE_CATEGORIES.has(getAssetCategory(asset))) continue;
          if (asset.battered && pts >= 2) {
            asset.battered = false;
            pts -= 2;
          }
          if (asset.track && asset.track.value < asset.track.max && pts > 0) {
            const heal = Math.min(pts, asset.track.max - asset.track.value);
            asset.track.value += heal;
            pts -= heal;
          }
        }
        clearImpact('Battered');
        appliedLog.value.push('Reparar (Instalação, 7 pts): veículos/equipamentos restaurados.');
      } else if (kind === 'resupply') {
        const cleared = clearImpact('Unprepared');
        const gain = cleared ? 1 : 2;
        char.tracks.supply.value = Math.min(char.tracks.supply.max, char.tracks.supply.value + gain);
        appliedLog.value.push(
          cleared ? 'Reabastecer: removeu Despreparado e +1 Suprimento.' : 'Reabastecer: +2 Suprimentos.'
        );
      }
    };

    const advanceClock = (id: string) => {
      const clk = campaign.data.character.clocks.find((c) => c.id === id);
      if (!clk || clk.filled >= clk.segments) return;
      clk.filled = Math.min(clk.segments, clk.filled + 1);
      if (clk.filled >= clk.segments) clk.complete = true;
      appliedLog.value.push(`Relógio "${clk.name || 'Sem Nome'}" avançou para ${clk.filled}/${clk.segments}.`);
    };

    const logToJournal = () => {
      const summary = appliedLog.value.length > 0 ? appliedLog.value.join(' | ') : 'Estadia realizada no enclave.';
      campaign.appendToJournal(
        0,
        `<div class="note roll"><b>[🏕 Estadiar no Enclave]</b> ${rollSummary.value ? `${rollSummary.value} — ` : ''}${summary}</div>`
      );
      $q.notify({ message: 'Estadia registrada no Diário.', color: 'positive', timeout: 1500 });
      emit('update:modelValue', false);
    };

    return {
      adds,
      inOwnEnclave,
      upkeepPaid,
      rollOutcome,
      rollSummary,
      outcomeClass,
      recoveriesLeft,
      appliedLog,
      ledger,
      availableScrap,
      supplyTrack,
      heartStat,
      hasSettlementLeader,
      activeClocks,
      payUpkeepAndReset,
      buyCappedSupply,
      rollSojourn,
      acceptEnclaveDemand,
      applyRecovery,
      advanceClock,
      logToJournal,
    };
  },
});
</script>
