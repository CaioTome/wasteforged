<template>
  <q-dialog
    v-model="show"
    position="bottom"
    transition-show="slide-up"
    transition-hide="slide-down"
    seamless
    class="roller"
  >
    <q-card class="column card-bg roller-card">
      <q-card-section class="row items-center justify-between q-pa-sm text-h6" v-if="d100Res > 0">
        <div class="col-shrink"><q-icon :name="`img:${icon.d10()}`" /><q-icon :name="`img:${icon.d10()}`" /></div>
        <div class="col-grow text-center">
          {{ d100Res }}
          <q-badge v-if="weirdnessRollRes" :color="weirdnessRollRes.triggered ? 'light-green-7' : 'secondary'" class="q-ml-xs">
            ☢ {{ weirdnessRollRes.dice }}: {{ weirdnessRollRes.roll }}
          </q-badge>
        </div>
        <q-btn class="col-shrink" dense flat icon="mdi-backspace-outline" @click="d100Res = 0; weirdnessRollRes = null" :size="btnSize" />
      </q-card-section>

      <q-card-section v-if="weirdnessRollRes?.triggered && weirdnessRollRes.text" class="q-px-sm q-pt-none q-pb-xs text-caption text-light-green-4">
        <b>☢ BIZARRICE:</b> {{ weirdnessRollRes.text }}
      </q-card-section>

      <q-card-section class="row items-center justify-between q-pa-sm text-h6" v-if="d6Res > 0">
        <div class="col-shrink"><q-icon name="mdi-dice-6" /></div>
        <div class="col-grow text-center">{{ d6Res }}</div>
        <q-btn class="col-shrink" dense flat icon="mdi-backspace-outline" @click="d6Res = 0" :size="btnSize" />
      </q-card-section>

      <q-card-section class="q-pa-sm" v-if="data.result">
        <div class="row text-center text-h6 items-center justify-center q-mb-sm">
          <div :class="data.action.color">
            {{ $t(`roll.outcomes.${data.result}`) }}
            <span v-if="data.challenge.match">{{ $t('roll.outcomes.withMatch') }}</span>
            <q-icon v-if="burnt" name="mdi-fire" />
          </div>
        </div>

        <div class="row items-center justify-between text-h6">
          <q-btn v-if="!burnt" :icon="adIcon" size="md" flat dense @click="reroll(true, false, false)">
            <q-tooltip>{{ $t('roller.rerollAction') }}</q-tooltip>
          </q-btn>
          <span v-if="!burnt">+</span>
          <span v-if="!burnt">{{ attribute }}</span>
          <span v-if="!burnt">=</span>
          <span v-if="burnt">{{ $t('character.momentum') }}</span>
          <span v-if="burnt">=</span>
          <span :class="data.action.color">{{ data.action.score }}</span>
          <span>{{ $t('roll.outcomes.vs') }}</span>
          <q-btn :class="data.challenge.die1.color" outline round size="md" @click="reroll(false, true, false)">
            {{ data.challenge.die1.roll }}
            <q-tooltip>{{ $t('roller.rerollChallenge') }}</q-tooltip>
          </q-btn>

          <q-btn :class="data.challenge.die2.color" outline round size="md" @click="reroll(false, false, true)">
            {{ data.challenge.die2.roll }}
            <q-tooltip>{{ $t('roller.rerollChallenge') }}</q-tooltip>
          </q-btn>
          <q-btn class="col-shrink" dense flat icon="mdi-backspace-outline" @click="data.result = ''" :size="btnSize">
            <q-tooltip>{{ $t('roller.clearResults') }}</q-tooltip>
          </q-btn>
        </div>
      </q-card-section>

      <q-card-section class="q-pa-sm q-mb-none">
        <div class="column q-gutter-y-xs">
          <q-btn-toggle
            class="full-width roller-toggle roller-toggle-stats"
            flat
            :options="statOpts"
            :aria-label="$t('roller.attribute')"
            dense
            spread
            no-caps
            v-model="select"
            :size="toggleBtnSize"
          />
          <q-btn-toggle
            class="full-width roller-toggle roller-toggle-tracks"
            flat
            :options="trackOpts"
            :aria-label="$t('roller.attribute')"
            dense
            spread
            no-caps
            v-model="select"
            :size="toggleBtnSize"
          />
        </div>
      </q-card-section>

      <q-card-section class="q-pa-sm">
        <div class="row items-center justify-between">
          <q-btn class="col-shrink" icon="expand_more" dense flat @click="close" :size="btnSize">
            <q-tooltip>{{ $t('roller.hideRoller') }}</q-tooltip>
          </q-btn>

          <q-btn class="col-shrink" dense flat @click="roll" :size="btnSize">
            <q-icon name="mdi-dice-6" />
            <q-icon :name="`img:${icon.d10()}`" />
            <q-icon :name="`img:${icon.d10()}`" />
            <q-tooltip>{{ $t('roller.rollAttrTip') }}</q-tooltip>
          </q-btn>

          <div class="col-shrink">
            <div class="row items-center">
              <q-btn class="col-shrink" dense flat icon="remove" @click="mDec" :size="btnSize">
                <q-tooltip>{{ $t('roller.decMomentum') }}</q-tooltip>
              </q-btn>
              <q-btn
                class="col-shrink"
                dense
                flat
                :label="campaign.data.character.tracks.momentum.value"
                icon="mdi-fire"
                @click="burn"
                :size="btnSize"
              >
                <q-tooltip>{{ $t('roller.burnMomentum') }}</q-tooltip>
              </q-btn>
              <q-btn class="col-shrink" dense flat icon="add" @click="mInc" :size="btnSize">
                <q-tooltip>{{ $t('roller.incMomentum') }}</q-tooltip>
              </q-btn>
            </div>
          </div>

          <q-btn class="col-shrink" dense flat icon="mdi-dice-6" @click="d6" :size="btnSize">
            <q-tooltip>{{ $t('roller.rollD6') }}</q-tooltip>
          </q-btn>

          <div class="col-shrink row items-center no-wrap">
            <q-btn class="col-shrink" dense flat @click="d100" :size="btnSize">
              <q-icon :name="`img:${icon.d10()}`" />
              <q-icon :name="`img:${icon.d10()}`" />
              <q-tooltip>{{ $t('roller.rollD100') }}</q-tooltip>
            </q-btn>
            <q-btn
              dense
              flat
              :color="withWeirdness ? 'light-green-5' : 'grey-6'"
              icon="mdi-radioactive"
              :size="btnSize"
              @click="withWeirdness = !withWeirdness"
            >
              <q-tooltip>Rolar d100 + Dado de Bizarrices juntos</q-tooltip>
            </q-btn>
          </div>

          <q-btn class="col-shrink" dense flat icon="save" @click="saveResult" :size="btnSize">
            <q-tooltip>{{ $t('roller.saveResultTip') }}</q-tooltip>
          </q-btn>
        </div>
      </q-card-section>
    </q-card>
  </q-dialog>
</template>

<script lang="ts">
import { defineComponent, computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useQuasar } from 'quasar';

import { ISelectOpt } from '../models';

import { useCampaign } from 'src/store/campaign';

import { d, moveRoll, NewRollData, updateResults } from 'src/lib/roll';
import { icon } from 'src/lib/icons';
import { IWeirdnessRollResult, rollWeirdnessDie } from 'src/lib/structures';

export default defineComponent({
  name: 'Roller',
  props: {
    modelValue: {
      type: Boolean,
    },
    btnSize: {
      type: String,
      default: 'md',
    },
  },
  emits: ['update:modelValue'],
  setup(props, ctx) {
    const show = ref(props.modelValue);
    watch(
      () => props.modelValue,
      () => (show.value = props.modelValue)
    );
    const close = () => {
      clear();
      show.value = false;
      ctx.emit('update:modelValue', show.value);
    };
    const clear = () => {
      d100Res.value = 0;
      weirdnessRollRes.value = null;
      d6Res.value = 0;
      data.value.result = '';
      burnt.value = false;
    };

    const campaign = useCampaign();
    const { t } = useI18n();
    const $q = useQuasar();
    const toggleBtnSize = computed(() => ($q.screen.lt.sm ? 'sm' : props.btnSize));
    const statOpts = computed((): ISelectOpt[] => {
      return [
        { label: t('stats.edge'), value: 'edge' },
        { label: t('stats.heart'), value: 'heart' },
        { label: t('stats.iron'), value: 'iron' },
        { label: t('stats.shadow'), value: 'shadow' },
        { label: t('stats.wits'), value: 'wits' },
      ];
    });
    const trackOpts = computed((): ISelectOpt[] => {
      return [
        { label: t('character.health'), value: 'health' },
        { label: t('character.spirit'), value: 'spirit' },
        { label: t('character.supply'), value: 'supply' },
      ];
    });

    const select = ref('edge');
    const attribute = computed((): number => {
      const ch = campaign.data.character;
      switch (select.value) {
        case 'edge':
          return Number(ch.stats.edge) || 0;
        case 'heart':
          return Number(ch.stats.heart) || 0;
        case 'iron':
          return Number(ch.stats.iron) || 0;
        case 'shadow':
          return Number(ch.stats.shadow) || 0;
        case 'wits':
          return Number(ch.stats.wits) || 0;
        case 'health':
          return Number(ch.tracks.health.value) || 0;
        case 'spirit':
          return Number(ch.tracks.spirit.value) || 0;
        case 'supply':
          return Number(ch.tracks.supply.value) || 0;
        default:
          return 0;
      }
    });

    watch(
      () => select.value,
      () => {
        clear();
      }
    );

    const data = ref(NewRollData());
    const roll = () => {
      burnt.value = false;
      data.value = moveRoll(
        attribute.value,
        0,
        Number(campaign.data.character.tracks.momentum.value) || 0
      );
    };

    const burnt = ref(false);
    const burn = () => {
      const m = Number(campaign.data.character.tracks.momentum.value) || 0;
      const r = Number(campaign.data.character.tracks.momentum.reset) || 0;
      if (data.value.result && data.value.result !== 'Strong Hit' && data.value.action.score < m) {
        data.value.action.score = m;
        campaign.data.character.tracks.momentum.value = r;
        data.value = updateResults(data.value);
        burnt.value = true;
      }
    };

    const adIcon = computed(() => {
      const m = Number(campaign.data.character.tracks.momentum.value) || 0;
      return m < 0 && Math.abs(m) === data.value.action.die
        ? `mdi-dice-${data.value.action.die}-outline`
        : `mdi-dice-${data.value.action.die}`;
    });

    const d100Res = ref(0);
    const withWeirdness = ref(true);
    const weirdnessRollRes = ref<IWeirdnessRollResult | null>(null);
    const d100 = () => {
      d100Res.value = d(100);
      if (withWeirdness.value) {
        const mode = campaign.data.weirdnessMode ?? 'padrao';
        weirdnessRollRes.value = mode === 'desligado' ? null : rollWeirdnessDie(mode, '[ironsworn-base/bizarrices-cursed-die]');
      } else {
        weirdnessRollRes.value = null;
      }
    };

    const d6Res = ref(0);
    const d6 = () => (d6Res.value = d(6));

    const reroll = (action: boolean, cd1: boolean, cd2: boolean) => {
      if (action) data.value.action.die = d(6);
      if (cd1) data.value.challenge.die1.roll = d(10);
      if (cd2) data.value.challenge.die2.roll = d(10);

      data.value.action.score = Number(data.value.action.die) + attribute.value;
      if (data.value.action.score > 10) data.value.action.score = 10; // Action score can't be higher than 10

      // Account for negative momentum
      const curMomentum = Number(campaign.data.character.tracks.momentum.value) || 0;
      if (curMomentum < 0 && Math.abs(curMomentum) === Math.abs(data.value.action.die)) {
        data.value.action.score -= data.value.action.die;
      }

      data.value.challenge.match = data.value.challenge.die1.roll === data.value.challenge.die2.roll;

      data.value = updateResults(data.value);
    };

    const saveResult = () => {
      if (!data.value.result) return;

      campaign.appendToJournal(
        0,
        `<div class="note actionroll"><b>[${data.value.result}: ${data.value.action.die} + ${attribute.value} = ${data.value.action.score} vs ${data.value.challenge.die1.roll} | ${data.value.challenge.die2.roll}]</b>&nbsp;</div>`
      );
    };

    const mInc = () => {
      const cur = Number(campaign.data.character.tracks.momentum.value) || 0;
      const max = Number(campaign.data.character.tracks.momentum.max);
      if (cur < max) campaign.data.character.tracks.momentum.value = cur + 1;
    };

    const mDec = () => {
      const cur = Number(campaign.data.character.tracks.momentum.value) || 0;
      const min = Number(campaign.data.character.tracks.momentum.min);
      if (cur > min) campaign.data.character.tracks.momentum.value = cur - 1;
    };

    return {
      show,
      close,
      campaign,
      icon,

      attribute,
      select,
      statOpts,
      trackOpts,
      toggleBtnSize,

      roll,
      reroll,
      burn,
      burnt,
      data,
      mInc,
      mDec,

      adIcon,

      d100,
      d100Res,
      withWeirdness,
      weirdnessRollRes,

      d6,
      d6Res,

      saveResult,
      clear,
    };
  },
});
</script>

<style lang="scss" scoped>
.roller-card {
  width: min(480px, 96vw);
  max-width: 96vw;
}

.roller-toggle {
  :deep(.q-btn) {
    min-width: 0;
    padding-left: 6px;
    padding-right: 6px;
    white-space: nowrap;
  }

  :deep(.q-btn__content) {
    overflow: hidden;
    text-overflow: ellipsis;
  }
}

@media (max-width: 599px) {
  .roller-toggle {
    :deep(.q-btn) {
      padding-left: 2px;
      padding-right: 2px;
      font-size: 0.78rem;
    }
  }
}
</style>
