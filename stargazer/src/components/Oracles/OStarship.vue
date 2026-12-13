<template>
  <div class="card-bg q-pa-xs">
    <div class="row items-center">
      <q-select
        class="col-grow"
        :label="$t('common.region')"
        v-model="regionSelect"
        :options="regionOpts"
        map-options
        emit-value
        dense
      />
    </div>

    <o-input :label="$t('common.name')" v-model="data.name" @roll="roll.Name" />

    <o-input :label="$t('oracles.fields.class')" v-model="data.class" @roll="roll.Class" />

    <o-input :label="$t('oracles.fields.fleet')" v-model="data.fleet" @roll="roll.Fleet" />

    <o-input :label="$t('oracles.fields.initialContact')" v-model="data.initialContact" @roll="roll.Cont" />

    <o-input :label="$t('oracles.fields.firstLook')" v-model="data.firstLook" @roll="roll.First" reroll />

    <o-input :label="$t('oracles.fields.mission')" v-model="data.mission" @roll="roll.Mission" />

    <o-btns save @save="btns.Save" initial @initial="btns.Initial" clear @clear="btns.Clear" />
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, ref } from 'vue';
import { useI18n } from 'vue-i18n';

import { ERegion, IStarship } from 'src/components/models';

import { useCampaign } from 'src/store/campaign';
import { useConfig } from 'src/store/config';

import * as oracle from 'src/lib/oracles';
import { getRegionOptions, resolveBaseRegion } from 'src/lib/config';
import { formatOracleAsAnnotation, NewShip } from 'src/lib/sector';

import OInput from './OInput.vue';
import OBtns from './OBtns.vue';

export default defineComponent({
  components: { OInput, OBtns },
  name: 'OStarship',
  setup() {
    const data = ref(NewShip());
    const config = useConfig();
    const { t } = useI18n();
    const regionSelect = ref<string>(ERegion.Terminus);
    const regionOpts = computed(() => getRegionOptions(config.data, t));

    const rollFleetValue = (): string => {
      const fleetRes = oracle.rollDetailed('Starforged/Oracles/Starships/Fleet');
      if (
        fleetRes.linkTarget === 'Starforged/Oracles/Starships/Mission' ||
        /Starship Mission/i.test(fleetRes.canonical)
      ) {
        const missionName = oracle.name('Starforged/Oracles/Starships/Mission');
        const base = resolveBaseRegion(config.data, regionSelect.value);
        return `${missionName}: ${oracle.roll(`Starforged/Oracles/Starships/Mission/${base}`)}`;
      }
      return fleetRes.result;
    };

    const roll = {
      Name: () => {
        data.value.name = oracle.roll('Starforged/Oracles/Starships/Name');
      },
      Class: () => {
        const typeRes = oracle.rollDetailed('Starforged/Oracles/Starships/Type');
        if (typeRes.linkTarget === 'Starforged/Oracles/Starships/Fleet' || /Fleet/i.test(typeRes.canonical)) {
          const fleetName = oracle.name('Starforged/Oracles/Starships/Fleet');
          data.value.class = `${fleetName}: ${rollFleetValue()}`;
        } else {
          data.value.class = typeRes.result;
        }
      },
      Fleet: () => {
        data.value.fleet = rollFleetValue();
      },
      Cont: () => {
        data.value.initialContact = oracle.roll('Starforged/Oracles/Starships/Initial_Contact');
      },
      First: () => {
        const f = oracle.roll('Starforged/Oracles/Starships/First_Look');
        data.value.firstLook ? (data.value.firstLook += ', ' + f) : (data.value.firstLook = f);
      },
      Mission: () => {
        const base = resolveBaseRegion(config.data, regionSelect.value);
        data.value.mission = oracle.roll(`Starforged/Oracles/Starships/Mission/${base}`);
      },
    };

    const btns = {
      Clear: () => {
        data.value = NewShip();
      },
      Initial: () => {
        btns.Clear();
        roll.Name();
        roll.Class();
        roll.First();
      },
      Save: (args: { sector: number; cell: string | number }) => {
        const storeCopy = JSON.parse(JSON.stringify(data.value)) as IStarship;
        const c = useCampaign();
        c.addAnnotation(
          args.sector,
          String(args.cell),
          formatOracleAsAnnotation(storeCopy.name, storeCopy as unknown as Record<string, unknown>, 'vehicle')
        );
      },
    };

    return {
      data,
      regionSelect,
      regionOpts,
      ERegion,

      roll,
      btns,
    };
  },
});
</script>
