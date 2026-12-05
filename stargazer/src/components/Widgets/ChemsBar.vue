<template>
  <q-expansion-item
    v-model="expanded"
    dense
    class="card-bg rounded-borders wf-tactical-card"
    header-class="q-py-xs"
  >
    <template v-slot:header>
      <q-item-section avatar>
        <q-icon name="mdi-medical-bag" color="info" />
      </q-item-section>
      <q-item-section>
        <div class="row items-center q-gutter-xs">
          <span class="sf-header text-h6">Fármacos &amp; Kit Médico (Chems)</span>
          <q-badge v-if="chemistAsset && chemistAsset.track" color="secondary" class="wf-mono">
            Doses: {{ chemistAsset.track.value }}/{{ chemistAsset.track.max }}
          </q-badge>
          <q-chip
            v-if="chems.combatChemActive"
            dense
            color="warning"
            text-color="dark"
            icon="mdi-lightning-bolt"
            class="chem-pulse text-weight-bold"
          >
            ⚡ Sob Efeito Químico (+1 {{ activeStatLabel }})
          </q-chip>
        </div>
      </q-item-section>
    </template>

    <div class="q-pa-sm q-gutter-y-sm">
      <!-- Forma de pagamento + Atalhos -->
      <div class="row items-center justify-between q-gutter-xs">
        <div class="row items-center q-gutter-xs">
          <span class="text-caption text-grey-4">Custo:</span>
          <q-btn-toggle
            dense
            unelevated
            no-caps
            size="xs"
            toggle-color="primary"
            v-model="paymentMode"
            :options="paymentOptions"
          />
        </div>

        <div class="row items-center q-gutter-xs">
          <q-btn
            outline
            dense
            no-caps
            size="sm"
            color="positive"
            icon="mdi-needle"
            label="Stimpak (+2 Saúde)"
            @click="useChem('stimpak')"
          />
          <q-btn
            outline
            dense
            no-caps
            size="sm"
            color="info"
            icon="mdi-flask"
            label="RadAway (-1 caixa)"
            @click="useChem('radaway')"
          />
          <q-btn
            outline
            dense
            no-caps
            size="sm"
            color="light-green-5"
            icon="mdi-shield-plus"
            label="Rad-X (Protegido -2)"
            @click="useChem('radx')"
          />
        </div>
      </div>

      <!-- Fármaco de Combate -->
      <div class="row items-center justify-between q-gutter-xs q-pt-xs" style="border-top: 1px solid rgba(255,255,255,0.08)">
        <div class="row items-center q-gutter-xs">
          <q-select
            dense
            outlined
            v-model="selectedStat"
            :options="statOptions"
            map-options
            emit-value
            style="min-width: 120px"
            label="Atributo Chem"
          />
          <q-btn
            v-if="!chems.combatChemActive"
            unelevated
            dense
            no-caps
            size="sm"
            color="warning"
            text-color="dark"
            icon="mdi-lightning-bolt"
            label="Usar Fármaco (+1 Atrib.)"
            @click="useChem('combat')"
          />
          <q-btn
            v-else
            outline
            dense
            no-caps
            size="sm"
            color="negative"
            icon="mdi-alert"
            label="Encerrar Cena / 1ª Falha (Suportar Estresse -1)"
            @click="triggerChemRebound"
          />
        </div>

        <div v-if="gearCheckText" class="text-caption wf-mono text-grey-3">
          {{ gearCheckText }}
        </div>
      </div>
    </div>
  </q-expansion-item>
</template>

<script lang="ts">
import { computed, defineComponent, ref, watch } from 'vue';
import { useQuasar } from 'quasar';

import { IChemState, IStats } from 'src/components/models';
import { useCampaign } from 'src/store/campaign';
import { moveRoll } from 'src/lib/roll';
import {
  CHEMIST_ASSET_ID,
  NewChemState,
  NewContaminationTrack,
  applyContaminationTreatment,
  findCharacterAsset,
  getEffectiveMaxHealth,
} from 'src/lib/wasteforgedHelpers';

type PaymentMode = 'dose' | 'supply' | 'checkGear' | 'free';

export default defineComponent({
  name: 'ChemsBar',
  emits: ['suffer-stress'],
  setup(_, { emit }) {
    const campaign = useCampaign();
    const $q = useQuasar();
    const expanded = ref(false);
    const selectedStat = ref<keyof IStats>('iron');
    const gearCheckText = ref('');

    const fallbackChems = NewChemState();
    watch(
      () => campaign.data.character,
      (ch) => {
        if (ch && !ch.chems) {
          ch.chems = NewChemState();
        }
      },
      { immediate: true }
    );

    const chems = computed<IChemState>(() => campaign.data.character.chems || fallbackChems);

    const chemistAsset = computed(() => findCharacterAsset(campaign.data.character, CHEMIST_ASSET_ID));
    const hasChemistFormula = computed(() => Boolean(chemistAsset.value?.items?.[2]?.marked));

    const paymentMode = ref<PaymentMode>(chemistAsset.value ? 'dose' : 'supply');

    const paymentOptions = computed(() => {
      const opts: Array<{ label: string; value: PaymentMode; disable?: boolean }> = [];
      if (chemistAsset.value?.track) {
        opts.push({
          label: `-1 Dose (${chemistAsset.value.track.value})`,
          value: 'dose',
          disable: chemistAsset.value.track.value <= 0,
        });
      }
      opts.push({
        label: 'Sacrificar Supr. (-1)',
        value: 'supply',
        disable: campaign.data.character.tracks.supply.value <= 0,
      });
      opts.push({ label: 'Conferir Equip.', value: 'checkGear' });
      opts.push({ label: 'Já no inventário', value: 'free' });
      return opts;
    });

    const statOptions = [
      { label: 'Agilidade', value: 'edge' },
      { label: 'Carisma', value: 'heart' },
      { label: 'Corpo', value: 'iron' },
      { label: 'Sombra', value: 'shadow' },
      { label: 'Mente', value: 'wits' },
    ];

    const activeStatLabel = computed(() => {
      const found = statOptions.find((s) => s.value === (chems.value.activeStat || 'iron'));
      return found?.label || 'Corpo';
    });

    const payCost = (): boolean => {
      const char = campaign.data.character;
      gearCheckText.value = '';
      if (paymentMode.value === 'dose') {
        if (!chemistAsset.value?.track || chemistAsset.value.track.value <= 0) {
          $q.notify({ message: 'Sem doses no Estoque de Doses.', color: 'negative', timeout: 1500 });
          return false;
        }
        chemistAsset.value.track.value -= 1;
        return true;
      }
      if (paymentMode.value === 'supply') {
        if (char.tracks.supply.value <= 0) {
          $q.notify({ message: 'Suprimentos em 0! Use Conferir Equipamento.', color: 'negative', timeout: 1500 });
          return false;
        }
        char.tracks.supply.value -= 1;
        return true;
      }
      if (paymentMode.value === 'checkGear') {
        const r = moveRoll(char.tracks.supply.value, 0, char.tracks.momentum.value);
        if (r.result === 'Miss') {
          gearCheckText.value = `Conferir Equipamento (+${char.tracks.supply.value}): ${r.action.score} vs [${r.challenge.die1.roll}, ${r.challenge.die2.roll}] → Falha (Pagar o Preço)`;
          $q.notify({ message: 'Falha em Conferir Equipamento — item indisponível!', color: 'negative', timeout: 2200 });
          return false;
        }
        if (r.result === 'Weak Hit') {
          char.tracks.supply.value = Math.max(0, char.tracks.supply.value - 1);
        }
        gearCheckText.value = `Conferir Equipamento: ${r.action.score} vs [${r.challenge.die1.roll}, ${r.challenge.die2.roll}] → ${
          r.result === 'Strong Hit' ? 'Sucesso Forte (+1 Ímpeto)' : 'Sucesso Fraco (-1 Supr.)'
        }`;
        if (r.result === 'Strong Hit') {
          char.tracks.momentum.value = Math.min(char.tracks.momentum.max, char.tracks.momentum.value + 1);
        }
        return true;
      }
      return true;
    };

    const useChem = (kind: 'stimpak' | 'radaway' | 'radx' | 'combat') => {
      if (!payCost()) return;
      const char = campaign.data.character;

      if (kind === 'stimpak') {
        const maxH = getEffectiveMaxHealth(char);
        char.tracks.health.value = Math.min(maxH, char.tracks.health.value + 2);
        if (hasChemistFormula.value) {
          char.tracks.momentum.value = Math.min(char.tracks.momentum.max, char.tracks.momentum.value + 1);
        }
        $q.notify({
          message: hasChemistFormula.value
            ? 'Stimpak aplicado: +2 Saúde e +1 Ímpeto (Fórmula Potencializada).'
            : 'Stimpak aplicado: +2 Saúde.',
          color: 'positive',
          timeout: 1800,
        });
      } else if (kind === 'radaway') {
        const extra = hasChemistFormula.value ? 1 : 0;
        applyContaminationTreatment(char, extra);
        $q.notify({
          message: hasChemistFormula.value
            ? 'RadAway potencializado aplicado (-2 caixas / bloqueio).'
            : 'RadAway aplicado (-1 caixa / bloqueio).',
          color: 'info',
          timeout: 1800,
        });
      } else if (kind === 'radx') {
        if (!char.contamination) char.contamination = NewContaminationTrack();
        char.contamination.protectedSteps = 2;
        $q.notify({ message: 'Rad-X ativo: Protegido (-2 ranques) na Contaminação.', color: 'positive', timeout: 1800 });
      } else if (kind === 'combat') {
        chems.value.combatChemActive = true;
        chems.value.activeStat = selectedStat.value;
        $q.notify({
          message: `Fármaco de Combate ativo: +1 em ${activeStatLabel.value} até o fim da cena / 1ª Falha.`,
          color: 'warning',
          timeout: 2200,
        });
      }
    };

    const triggerChemRebound = () => {
      chems.value.combatChemActive = false;
      emit('suffer-stress');
    };

    return {
      expanded,
      chems,
      chemistAsset,
      paymentMode,
      paymentOptions,
      selectedStat,
      statOptions,
      activeStatLabel,
      gearCheckText,
      useChem,
      triggerChemRebound,
    };
  },
});
</script>

<style lang="scss" scoped>
.chem-pulse {
  animation: chemPulse 2s infinite;
}

@keyframes chemPulse {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.78;
  }
}
</style>
