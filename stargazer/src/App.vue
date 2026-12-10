<template>
  <!-- Global Scaleform-style multiplicative phosphor SVG filter for FO4Icons & monochrome assets -->
  <svg
    aria-hidden="true"
    focusable="false"
    style="position: absolute; width: 0; height: 0; overflow: hidden; pointer-events: none"
  >
    <defs>
      <filter id="pipboy-phosphor" color-interpolation-filters="sRGB">
        <feColorMatrix type="matrix" :values="phosphorMatrix" />
      </filter>
    </defs>
  </svg>

  <router-view v-if="loaded" />
  <div v-else class="pip-boot-screen" :class="{ crt: crtEnabled }" v-on:click="skipIntro">
    <div class="column q-pa-xl text-h6 self-center text-primary" style="height: 100%; width: 100%">
      <div class="pip-mono q-mb-xs" v-for="(line, i) in msg" :key="i">
        {{ line }}
      </div>
    </div>
  </div>
</template>
<script lang="ts">
import { defineComponent, watch, ref, onMounted, computed } from 'vue';
import { useI18n } from 'vue-i18n';

import { AppLocale, isAppLocale } from './components/models';
import { applyRuntimeLocale } from './i18n';
import { getCurrentStarforged } from './lib/dataforged';
import { applyTheme, computePhosphorMatrix } from './lib/theme';
import { useConfig } from './store/config';
import { useCampaign } from './store/campaign';
import { useAssets } from './store/assets';
import { useOracles } from './store/oracles';

import { debounce, useQuasar } from 'quasar';
import { sleep } from './lib/util';
import { isSaving } from './lib/ui';

export default defineComponent({
  name: 'App',
  setup() {
    const { t } = useI18n();
    let skipIntro = () => {
      /* placeholder */
    };
    const skip = new Promise<void>((resolve) => (skipIntro = resolve));
    const skippableSleep = (ms: number) => Promise.race([skip, sleep(ms)]);

    const loaded = ref(false);
    const msg = ref(<string[]>['']);

    const writeLine = async (text: string) => {
      msg.value.push('');
      for (let i = 0; i < text.length; i++) {
        await skippableSleep(40);
        msg.value[msg.value.length - 1] += text.charAt(i);
      }
    };

    const $q = useQuasar();
    $q.dark.set(true);

    const campaign = useCampaign();

    const renderIntro = async () => {
      await writeLine(t('app.boot.booting'));
      await skippableSleep(500);
      await writeLine(t('app.boot.assessing'));
      await skippableSleep(500);
      await writeLine(t('app.boot.loading'));
      await skippableSleep(500);
      // await writeLine('::synchronising...');
      //await skippableSleep(500);
      await writeLine(t('app.boot.welcome', { name: (campaign.data.character.name || '').toUpperCase() }));
      await sleep(500);
    };

    const initialiseData = async () => {
      const assets = useAssets();
      const oracles = useOracles();

      getCurrentStarforged();
      await campaign.populateStore().catch((err) => console.log(err));
      await assets.populateStore().catch((err) => console.log(err));
      await oracles.populateStore().catch((err) => console.log(err));
    };

    const config = useConfig();

    onMounted(async () => {
      if (config.data.skipBoot) {
        await initialiseData();
      } else {
        await Promise.all([initialiseData(), renderIntro()]);
      }
      loaded.value = true;
    });

    watch(
      () => config.$state.data.locale,
      (newLocale) => {
        const target: AppLocale = isAppLocale(newLocale) ? newLocale : 'pt-BR';
        applyRuntimeLocale(target);
      },
      { immediate: true }
    );

    watch(
      () => config.$state.data.theme,
      (newTheme) => {
        applyTheme(newTheme);
      },
      { deep: true, immediate: true }
    );

    watch(
      () => config.$state,
      async () => {
        await config.save();
      },
      { deep: true }
    );

    watch(
      () => config.$state.data.current,
      async () => {
        await campaign.load(config.data.current);
      }
    );

    watch(
      () => campaign.$state,
      debounce(async () => {
        isSaving.value = true;
        await campaign.save();
        await sleep(200);
        isSaving.value = false;
      }, 1000),
      { deep: true }
    );

    const crtEnabled = computed(() => Boolean(config.data.crtMode));
    const phosphorMatrix = computed(() =>
      computePhosphorMatrix(config.data.theme?.primary || '#18ff62')
    );

    return {
      skipIntro,
      loaded,
      msg,
      crtEnabled,
      phosphorMatrix,
    };
  },
});
</script>

<style lang="sass">
.card-bg
  background: var(--sf-card-bg, $bg-card)

.asset-bg
  background-color: var(--sf-dark-bg, $dark-page)

.asset-card
  width: 350px

.field
  background: $field

p
  margin-bottom: 5px
  padding-bottom: 0px

.asset-text > ul
  padding: 5px
  margin: 0
  list-style-type: '-'

.asset-text > ul > li
  margin-top: 3px
</style>
